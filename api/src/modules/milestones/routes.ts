import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../db';
import { stampCreate, stampUpdate } from '../../lib/audit';
import { diffFields, recordHistory } from '../../lib/history';
import { HttpError } from '../../lib/http';
import { fromDateColumn, todayInIndia, toDateColumn } from '../../lib/india-date';
import { projectProgress } from '../../lib/milestone-status';
import { asyncRoute } from '../async-route';
import { buildBoard } from './board';
import { setResponsibility } from './responsibility';
import {
  assertMilestoneWritable,
  assertProjectWritable,
  assertTaskWritable,
  descriptionField,
  loadMilestone,
  loadProject,
  lockTask,
  nameField,
  person,
  presentMilestone,
  presentTask,
  targetDateField,
  vendorsOf,
  withMilestoneSync,
} from './shared';

// VM-002 milestones and tasks (contracts/http-api.md). Every route needs a session; all three roles may use them, as
// spec section 4 approves. Status and progress are never accepted from staff (FR-031): the strict schemas refuse them.

const milestoneCreate = z.object({ name: nameField, description: descriptionField.optional(), target_date: targetDateField.optional() }).strict();
const milestonePatch = milestoneCreate.partial().strict();
const taskCreate = z
  .object({ name: nameField, description: descriptionField.optional(), milestone_id: z.string().uuid('Choose a milestone from this project.').nullable().optional() })
  .strict();
const taskPatch = taskCreate.partial().strict();
const statusSchema = z
  .object({
    status: z.enum(['NOT_STARTED', 'IN_PROGRESS', 'DONE'], {
      errorMap: (_issue, ctx) => ({ message: ctx.data === undefined ? 'Status is required.' : 'Status must be Not Started, In Progress or Done.' }),
    }),
  })
  .strict();
const responsibilitySchema = z
  .object({
    kind: z.enum(['NONE', 'FIRM_TEAM', 'VENDORS'], { errorMap: () => ({ message: 'Choose No responsible party, Firm team, or vendors.' }) }),
    vendor_ids: z.array(z.string().uuid('Choose vendors linked to this project.')).optional(),
  })
  .strict()
  .superRefine((body, ctx) => {
    const count = new Set(body.vendor_ids ?? []).size;
    if (body.kind === 'VENDORS' && count === 0) ctx.addIssue({ code: 'custom', path: ['vendor_ids'], message: 'Choose at least one vendor.' });
    if (body.kind !== 'VENDORS' && count > 0) ctx.addIssue({ code: 'custom', path: ['vendor_ids'], message: 'Vendors can only be named when vendors are responsible.' });
  });

const milestoneSnapshot = (row: { name: string; description: string | null; targetDate: Date | null }) => ({
  name: row.name,
  description: row.description,
  target_date: row.targetDate ? fromDateColumn(row.targetDate) : null,
});

async function presentMilestoneById(id: string) {
  return presentMilestone(await loadMilestone(id), todayInIndia());
}

async function presentTaskById(id: string) {
  const task = await prisma.task.findUniqueOrThrow({
    where: { id },
    include: { milestone: { include: { vendors: { where: { removedAt: null }, include: { vendor: { select: { id: true, name: true, archived: true } } } } } } },
  });
  return presentTask(task, task.milestone ? { kind: task.milestone.responsibleKind, vendors: vendorsOf(task.milestone) } : null);
}

// A milestone a task may belong to: on the same project and not archived.
async function usableMilestone(tx: Prisma.TransactionClient, projectId: string, milestoneId: string) {
  const milestone = await tx.milestone.findUnique({ where: { id: milestoneId } });
  if (!milestone || milestone.projectId !== projectId) {
    throw new HttpError(409, 'That milestone belongs to another project.', { code: 'MILESTONE_NOT_ON_PROJECT' });
  }
  assertMilestoneWritable(milestone);
  return milestone;
}

export const milestoneRouter = Router();

milestoneRouter.get(
  '/projects/:projectId/board',
  asyncRoute(async (req, res) => {
    res.json(await buildBoard(req.params.projectId));
  }),
);

milestoneRouter.post(
  '/projects/:projectId/milestones',
  asyncRoute(async (req, res) => {
    const project = await loadProject(req.params.projectId);
    const body = milestoneCreate.parse(req.body);
    assertProjectWritable(project);
    const actor = req.staff!.id;
    const id = await prisma.$transaction(async (tx) => {
      const created = await tx.milestone.create({
        data: {
          projectId: project.id,
          name: body.name,
          description: body.description ?? null,
          targetDate: body.target_date ? toDateColumn(body.target_date) : null,
          ...stampCreate(actor),
        },
      });
      await recordHistory(tx, {
        target: { projectId: project.id },
        action: 'CREATED',
        actorId: actor,
        details: { milestone: { id: created.id, name: created.name }, ...(body.target_date ? { target_date: body.target_date } : {}) },
      });
      return created.id;
    });
    res.status(201).json(await presentMilestoneById(id));
  }),
);

milestoneRouter.patch(
  '/milestones/:id',
  asyncRoute(async (req, res) => {
    const existing = await loadMilestone(req.params.id);
    const body = milestonePatch.parse(req.body);
    assertProjectWritable(existing.project);
    assertMilestoneWritable(existing);
    const actor = req.staff!.id;
    await prisma.$transaction(async (tx) => {
      const updated = await tx.milestone.update({
        where: { id: existing.id },
        data: {
          ...(body.name !== undefined ? { name: body.name } : {}),
          ...(body.description !== undefined ? { description: body.description } : {}),
          ...(body.target_date !== undefined ? { targetDate: body.target_date ? toDateColumn(body.target_date) : null } : {}),
          ...stampUpdate(actor),
        },
      });
      const changes = diffFields(milestoneSnapshot(existing), milestoneSnapshot(updated), ['name', 'description', 'target_date']);
      if (Object.keys(changes).length > 0) {
        await recordHistory(tx, { target: { projectId: existing.projectId }, action: 'EDITED', actorId: actor, changes, details: { milestone: { id: updated.id, name: updated.name } } });
      }
    });
    res.json(await presentMilestoneById(existing.id));
  }),
);

for (const [action, archived] of [
  ['archive', true],
  ['restore', false],
] as const) {
  milestoneRouter.post(
    `/milestones/:id/${action}`,
    asyncRoute(async (req, res) => {
      const existing = await loadMilestone(req.params.id);
      assertProjectWritable(existing.project);
      const actor = req.staff!.id;
      if (existing.archived !== archived) {
        await prisma.$transaction(async (tx) => {
          await tx.milestone.update({ where: { id: existing.id }, data: { archived, ...stampUpdate(actor) } });
          await recordHistory(tx, {
            target: { projectId: existing.projectId },
            action: archived ? 'ARCHIVED' : 'RESTORED',
            actorId: actor,
            details: { milestone: { id: existing.id, name: existing.name } },
          });
        });
      }
      res.json(await presentMilestoneById(existing.id));
    }),
  );
}

milestoneRouter.put(
  '/milestones/:id/responsibility',
  asyncRoute(async (req, res) => {
    const body = responsibilitySchema.parse(req.body);
    await prisma.$transaction((tx) =>
      setResponsibility(tx, { milestoneId: req.params.id, kind: body.kind, vendorIds: [...new Set(body.vendor_ids ?? [])], actorId: req.staff!.id }),
    );
    res.json(await presentMilestoneById(req.params.id));
  }),
);

milestoneRouter.get(
  '/milestones/:id/history',
  asyncRoute(async (req, res) => {
    const milestone = await loadMilestone(req.params.id);
    const changes = await prisma.milestoneStatusChange.findMany({
      where: { milestoneId: milestone.id },
      include: { triggerTask: { select: { id: true, name: true } }, createdBy: person },
      orderBy: { seq: 'asc' },
    });
    res.json({
      milestone: { id: milestone.id, name: milestone.name },
      status_changes: changes.map((change) => ({
        id: change.id,
        old_status: change.oldStatus,
        new_status: change.newStatus,
        automatic: change.automatic,
        trigger_task: change.triggerTask,
        created_at: change.createdAt.toISOString(),
        created_by: change.createdBy,
      })),
    });
  }),
);

milestoneRouter.post(
  '/projects/:projectId/tasks',
  asyncRoute(async (req, res) => {
    const project = await loadProject(req.params.projectId);
    const body = taskCreate.parse(req.body);
    assertProjectWritable(project);
    const actor = req.staff!.id;
    const id = randomUUID();
    await prisma.$transaction((tx) =>
      withMilestoneSync(tx, { milestoneIds: [body.milestone_id], actorId: actor, triggerTaskId: () => id }, async () => {
        const milestone = body.milestone_id ? await usableMilestone(tx, project.id, body.milestone_id) : null;
        await tx.task.create({
          data: { id, projectId: project.id, milestoneId: milestone?.id ?? null, name: body.name, description: body.description ?? null, ...stampCreate(actor) },
        });
        await recordHistory(tx, {
          target: { projectId: project.id },
          action: 'CREATED',
          actorId: actor,
          details: { task: { id, name: body.name }, ...(milestone ? { milestone: { id: milestone.id, name: milestone.name } } : {}) },
        });
      }),
    );
    res.status(201).json(await presentTaskById(id));
  }),
);

async function loadTask(id: string) {
  const task = await prisma.task.findUnique({ where: { id }, include: { project: true, milestone: true } });
  if (!task) throw new HttpError(404, 'Task not found.');
  return task;
}

milestoneRouter.patch(
  '/tasks/:id',
  asyncRoute(async (req, res) => {
    const existing = await loadTask(req.params.id);
    const body = taskPatch.parse(req.body);
    assertProjectWritable(existing.project);
    const actor = req.staff!.id;
    const nextMilestoneId = body.milestone_id === undefined ? existing.milestoneId : body.milestone_id;
    await prisma.$transaction((tx) =>
      withMilestoneSync(tx, { milestoneIds: [existing.milestoneId, nextMilestoneId], actorId: actor, triggerTaskId: () => existing.id }, async () => {
        await lockTask(tx, existing.id);
        const task = await tx.task.findUniqueOrThrow({ where: { id: existing.id }, include: { milestone: true } });
        if (task.milestone) assertMilestoneWritable(task.milestone);
        assertTaskWritable(task);
        const target = nextMilestoneId && nextMilestoneId !== task.milestoneId ? await usableMilestone(tx, task.projectId, nextMilestoneId) : task.milestone;
        const updated = await tx.task.update({
          where: { id: task.id },
          data: {
            ...(body.name !== undefined ? { name: body.name } : {}),
            ...(body.description !== undefined ? { description: body.description } : {}),
            milestoneId: nextMilestoneId ?? null,
            ...stampUpdate(actor),
          },
        });
        const changes = diffFields(
          { name: task.name, description: task.description, milestone: task.milestone?.name ?? null },
          { name: updated.name, description: updated.description, milestone: nextMilestoneId ? target!.name : null },
          ['name', 'description', 'milestone'],
        );
        if (Object.keys(changes).length > 0) {
          await recordHistory(tx, { target: { projectId: task.projectId }, action: 'EDITED', actorId: actor, changes, details: { task: { id: task.id, name: updated.name } } });
        }
      }),
    );
    res.json(await presentTaskById(existing.id));
  }),
);

for (const [action, archived] of [
  ['archive', true],
  ['restore', false],
] as const) {
  milestoneRouter.post(
    `/tasks/:id/${action}`,
    asyncRoute(async (req, res) => {
      const existing = await loadTask(req.params.id);
      assertProjectWritable(existing.project);
      const actor = req.staff!.id;
      await prisma.$transaction((tx) =>
        withMilestoneSync(tx, { milestoneIds: [existing.milestoneId], actorId: actor, triggerTaskId: () => existing.id }, async () => {
          await lockTask(tx, existing.id);
          const task = await tx.task.findUniqueOrThrow({ where: { id: existing.id }, include: { milestone: true } });
          if (task.milestone) assertMilestoneWritable(task.milestone);
          if (task.archived === archived) return;
          await tx.task.update({ where: { id: task.id }, data: { archived, ...stampUpdate(actor) } });
          await recordHistory(tx, {
            target: { projectId: task.projectId },
            action: archived ? 'ARCHIVED' : 'RESTORED',
            actorId: actor,
            details: { task: { id: task.id, name: task.name } },
          });
        }),
      );
      res.json(await presentTaskById(existing.id));
    }),
  );
}

// T012 (FR-016, FR-022, FR-026): one move, one permanent entry. Moving to the status the task already has records
// nothing, so two people dropping the same card at once leave one entry.
milestoneRouter.post(
  '/tasks/:id/status',
  asyncRoute(async (req, res) => {
    const existing = await loadTask(req.params.id);
    const body = statusSchema.parse(req.body);
    const actor = req.staff!.id;
    await prisma.$transaction((tx) =>
      withMilestoneSync(tx, { milestoneIds: [existing.milestoneId], actorId: actor, triggerTaskId: () => existing.id }, async () => {
        await lockTask(tx, existing.id);
        const task = await tx.task.findUniqueOrThrow({ where: { id: existing.id }, include: { project: true, milestone: true } });
        if (task.milestoneId !== existing.milestoneId) {
          throw new HttpError(409, 'This task was just moved to another milestone. Reload the board and try again.', { code: 'TASK_MOVED' });
        }
        assertProjectWritable(task.project);
        if (task.milestone) assertMilestoneWritable(task.milestone);
        assertTaskWritable(task);
        if (task.status === body.status) return;
        await tx.task.update({ where: { id: task.id }, data: { status: body.status, ...stampUpdate(actor) } });
        await tx.taskStatusChange.create({ data: { taskId: task.id, oldStatus: task.status, newStatus: body.status, source: 'STAFF', ...stampCreate(actor) } });
      }),
    );
    const tasks = await prisma.task.findMany({ where: { projectId: existing.projectId }, select: { status: true, archived: true, milestone: { select: { archived: true } } } });
    res.json({
      task: await presentTaskById(existing.id),
      milestone: existing.milestoneId ? await presentMilestoneById(existing.milestoneId) : null,
      project_progress: projectProgress(tasks.map((task) => ({ status: task.status, archived: task.archived, milestoneArchived: task.milestone ? task.milestone.archived : null }))),
    });
  }),
);

milestoneRouter.get(
  '/tasks/:id/history',
  asyncRoute(async (req, res) => {
    const task = await loadTask(req.params.id);
    const changes = await prisma.taskStatusChange.findMany({ where: { taskId: task.id }, include: { createdBy: person }, orderBy: { seq: 'asc' } });
    res.json({
      task: { id: task.id, name: task.name },
      status_changes: changes.map((change) => ({
        id: change.id,
        old_status: change.oldStatus,
        new_status: change.newStatus,
        source: change.source,
        created_at: change.createdAt.toISOString(),
        created_by: change.createdBy,
      })),
    });
  }),
);
