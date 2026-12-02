import { randomUUID } from 'node:crypto';
import type { Prisma } from '@prisma/client';
import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../db';
import { stampCreate, stampUpdate } from '../../lib/audit';
import { diffFields, recordHistory } from '../../lib/history';
import { HttpError } from '../../lib/http';
import { moneyString } from '../../lib/money';
import { conflictingBookings, timeProblem, type Booking } from '../../lib/overlap';
import { planClearPrice, planFixedPrice, type StoredPrice } from '../../lib/price';
import { asyncRoute } from '../async-route';

// Price and costing-sheet changes lock the schedule row so two of them never run against the same pricing mode.
// VM-002 FR-061 (T038): they are refused while the schedule's project is archived; its records stay readable.
export async function lockSchedule(tx: Prisma.TransactionClient, id: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM work_schedules WHERE id = ${id}::uuid FOR UPDATE`;
  const schedule = await tx.workSchedule.findUnique({ where: { id }, select: { project: { select: { archived: true } } } });
  if (schedule?.project.archived) throw projectArchived();
}

function projectArchived(): HttpError {
  return new HttpError(409, 'This project is archived. Its schedules, prices and costing sheets are read-only until it is restored.', { code: 'PROJECT_ARCHIVED' });
}

function storedPrices(
  entries: { id: string; kind: StoredPrice['kind']; amount: Prisma.Decimal; reversesEntryId: string | null }[],
): StoredPrice[] {
  return entries.map((entry) => ({
    id: entry.id,
    kind: entry.kind,
    amount: moneyString(entry.amount),
    reversesEntryId: entry.reversesEntryId,
  }));
}

const scheduleSchema = z.object({
  vendor_id: z.string().uuid(),
  // VM-002 FR-039, FR-041: every new or edited schedule is for a milestone of its project.
  milestone_id: z.string({ required_error: 'Choose a milestone.', invalid_type_error: 'Choose a milestone.' }).uuid('Choose a milestone.'),
  task: z.string().trim().min(1, 'Task is required.'),
  work_date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date is required.'),
  start_time: z.string(),
  end_time: z.string(),
  required_team_size: z.number().int().min(1, 'Required team size must be a whole number of 1 or greater.'),
});

const patchSchema = scheduleSchema.omit({ vendor_id: true });
const priceSchema = z.object({ amount: z.string() });

function dateOnly(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function asDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

// VM-002 (FR-039): a schedule's milestone must be on the schedule's project and not archived.
async function requireMilestone(milestoneId: string, projectId: string) {
  const milestone = await prisma.milestone.findUnique({ where: { id: milestoneId } });
  if (!milestone || milestone.projectId !== projectId) {
    throw new HttpError(409, 'That milestone belongs to another project.', { code: 'MILESTONE_NOT_ON_PROJECT' });
  }
  if (milestone.archived) throw new HttpError(409, 'This milestone is archived. Restore it before scheduling work for it.', { code: 'MILESTONE_ARCHIVED' });
  return milestone;
}

// VM-002 FR-045: earlier schedule values stay traceable in the project history.
const SCHEDULE_FIELDS = ['milestone', 'task', 'work_date', 'start_time', 'end_time', 'required_team_size'];
function scheduleSnapshot(row: { task: string; workDate: Date; startTime: string; endTime: string; requiredTeamSize: number }, milestone: string | null) {
  return { milestone, task: row.task, work_date: asDate(row.workDate), start_time: row.startTime, end_time: row.endTime, required_team_size: row.requiredTeamSize };
}

export async function presentSchedule(id: string) {
  const schedule = await prisma.workSchedule.findUnique({
    where: { id },
    include: {
      milestone: { select: { id: true, name: true } },
      prices: { include: { createdBy: { select: { id: true, name: true } } }, orderBy: { createdAt: 'asc' } },
      files: {
        include: { createdBy: { select: { id: true, name: true } }, updatedBy: { select: { id: true, name: true } } },
        orderBy: { createdAt: 'asc' },
      },
    },
  });
  if (!schedule) throw new HttpError(404, 'Schedule not found.');
  const prices = schedule.prices.map((entry) => ({
    id: entry.id,
    amount: moneyString(entry.amount),
    kind: entry.kind,
    reverses_entry_id: entry.reversesEntryId,
    created_at: entry.createdAt.toISOString(),
    author: entry.createdBy,
  }));
  const files = schedule.files.map((file) => ({
    id: file.id,
    original_filename: file.originalFilename,
    media_type: file.mediaType,
    byte_size: file.byteSize,
    archived: file.archived,
    created_at: file.createdAt.toISOString(),
    author: file.createdBy,
    archived_at: file.archived ? file.updatedAt.toISOString() : null,
    archived_by: file.archived ? file.updatedBy : null,
  }));
  const open = [...schedule.prices].reverse().find((entry) => entry.kind === 'CHARGE' && !schedule.prices.some((other) => other.reversesEntryId === entry.id));
  return {
    id: schedule.id,
    vendor_id: schedule.vendorId,
    project_id: schedule.projectId,
    milestone: schedule.milestone,
    task: schedule.task,
    work_date: asDate(schedule.workDate),
    start_time: schedule.startTime,
    end_time: schedule.endTime,
    required_team_size: schedule.requiredTeamSize,
    pricing_mode: schedule.pricingMode,
    archived: schedule.archived,
    current_price: open
      ? { id: open.id, amount: moneyString(open.amount), created_at: open.createdAt.toISOString() }
      : null,
    price_history: prices,
    current_file: files.find((file) => !file.archived) ?? null,
    file_history: files,
  };
}

async function conflictsFor(candidate: Booking) {
  const rows = await prisma.workSchedule.findMany({
    where: { vendorId: candidate.vendorId, workDate: dateOnly(candidate.workDate), archived: false },
    include: { project: { select: { name: true } } },
  });
  const hits = conflictingBookings(
    candidate,
    rows.map((row) => ({
      id: row.id,
      vendorId: row.vendorId,
      projectId: row.projectId,
      workDate: asDate(row.workDate),
      start: row.startTime,
      end: row.endTime,
      archived: row.archived,
    })),
  );
  const byId = new Map(rows.map((row) => [row.id, row]));
  return hits.map((hit) => {
    const row = byId.get(hit.id)!;
    return {
      id: row.id,
      project_id: row.projectId,
      project_name: row.project.name,
      task: row.task,
      start_time: row.startTime,
      end_time: row.endTime,
    };
  });
}

async function requireLinked(vendorId: string, projectId: string) {
  // Only a current assignment counts as linked; a removed one is a past assignment (Feature 004 FR-013).
  const link = await prisma.vendorProjectLink.findFirst({
    where: { vendorId, projectId, removedAt: null },
    include: { vendor: true, project: true },
  });
  if (!link) throw new HttpError(409, 'The vendor is not linked to this project.', { code: 'NOT_LINKED' });
  if (link.vendor.archived || link.project.archived) {
    throw new HttpError(409, 'The vendor or the project is archived.', { code: 'ARCHIVED' });
  }
}

export const scheduleRouter = Router();

scheduleRouter.post(
  '/projects/:projectId/schedules',
  asyncRoute(async (req, res) => {
    const body = scheduleSchema.parse(req.body);
    const problem = timeProblem(body.start_time, body.end_time);
    if (problem) throw new HttpError(400, 'Check the highlighted fields.', { fields: { end_time: problem } });
    await requireLinked(body.vendor_id, req.params.projectId);
    const milestone = await requireMilestone(body.milestone_id, req.params.projectId);
    const id = randomUUID();
    const conflicts = await conflictsFor({
      id,
      vendorId: body.vendor_id,
      projectId: req.params.projectId,
      workDate: body.work_date,
      start: body.start_time,
      end: body.end_time,
      archived: false,
    });
    const actor = req.staff!.id;
    await prisma.$transaction(async (tx) => {
      const created = await tx.workSchedule.create({
        data: {
          id,
          vendorId: body.vendor_id,
          projectId: req.params.projectId,
          milestoneId: milestone.id,
          task: body.task,
          workDate: dateOnly(body.work_date),
          startTime: body.start_time,
          endTime: body.end_time,
          requiredTeamSize: body.required_team_size,
          ...stampCreate(actor),
        },
        include: { vendor: { select: { id: true, name: true } } },
      });
      await recordHistory(tx, {
        target: { projectId: req.params.projectId },
        action: 'CREATED',
        actorId: actor,
        details: { schedule: { id, name: body.task }, vendor: created.vendor, ...scheduleSnapshot(created, milestone.name) },
      });
    });
    const schedule = await presentSchedule(id);
    res.status(201).json({ ...schedule, conflicts });
  }),
);

scheduleRouter.get(
  '/schedules/:id',
  asyncRoute(async (req, res) => {
    res.json(await presentSchedule(req.params.id));
  }),
);

scheduleRouter.patch(
  '/schedules/:id',
  asyncRoute(async (req, res) => {
    const existing = await prisma.workSchedule.findUnique({ where: { id: req.params.id } });
    if (!existing) throw new HttpError(404, 'Schedule not found.');
    const body = patchSchema.parse(req.body);
    const problem = timeProblem(body.start_time, body.end_time);
    if (problem) throw new HttpError(400, 'Check the highlighted fields.', { fields: { end_time: problem } });
    await requireLinked(existing.vendorId, existing.projectId);
    const milestone = await requireMilestone(body.milestone_id, existing.projectId);
    const conflicts = await conflictsFor({
      id: existing.id,
      vendorId: existing.vendorId,
      projectId: existing.projectId,
      workDate: body.work_date,
      start: body.start_time,
      end: body.end_time,
      archived: false,
    });
    const actor = req.staff!.id;
    await prisma.$transaction(async (tx) => {
      const before = await tx.workSchedule.findUniqueOrThrow({ where: { id: existing.id }, include: { milestone: { select: { name: true } } } });
      const updated = await tx.workSchedule.update({
        where: { id: existing.id },
        data: {
          milestoneId: milestone.id,
          task: body.task,
          workDate: dateOnly(body.work_date),
          startTime: body.start_time,
          endTime: body.end_time,
          requiredTeamSize: body.required_team_size,
          ...stampUpdate(actor),
        },
      });
      const changes = diffFields(scheduleSnapshot(before, before.milestone?.name ?? null), scheduleSnapshot(updated, milestone.name), SCHEDULE_FIELDS);
      if (Object.keys(changes).length > 0) {
        await recordHistory(tx, { target: { projectId: existing.projectId }, action: 'EDITED', actorId: actor, changes, details: { schedule: { id: existing.id, name: updated.task } } });
      }
    });
    res.json({ ...(await presentSchedule(existing.id)), conflicts });
  }),
);

scheduleRouter.post(
  '/schedules/:id/archive',
  asyncRoute(async (req, res) => {
    const existing = await prisma.workSchedule.findUnique({ where: { id: req.params.id }, include: { project: { select: { archived: true } } } });
    if (!existing) throw new HttpError(404, 'Schedule not found.');
    if (existing.project.archived) throw projectArchived();
    await prisma.workSchedule.update({
      where: { id: existing.id },
      data: { archived: true, ...stampUpdate(req.staff!.id) },
    });
    res.json(await presentSchedule(existing.id));
  }),
);

scheduleRouter.put(
  '/schedules/:id/price',
  asyncRoute(async (req, res) => {
    const body = priceSchema.parse(req.body);
    const actor = req.staff!.id;
    await prisma.$transaction(async (tx) => {
      await lockSchedule(tx, req.params.id);
      const schedule = await tx.workSchedule.findUnique({
        where: { id: req.params.id },
        include: { prices: { orderBy: { createdAt: 'asc' } } },
      });
      if (!schedule) throw new HttpError(404, 'Schedule not found.');
      const plan = planFixedPrice(schedule.pricingMode, storedPrices(schedule.prices), body.amount);
      if (plan.reversal) {
        await tx.taskPriceEntry.create({
          data: {
            scheduleId: schedule.id,
            amount: plan.reversal.amount,
            kind: 'REVERSAL',
            reversesEntryId: plan.reversal.reversesEntryId,
            ...stampCreate(actor),
          },
        });
      }
      await tx.taskPriceEntry.create({
        data: {
          scheduleId: schedule.id,
          amount: plan.chargeAmount,
          kind: 'CHARGE',
          ...stampCreate(actor),
        },
      });
      await tx.workSchedule.update({
        where: { id: schedule.id },
        data: { pricingMode: 'FIXED', ...stampUpdate(actor) },
      });
    });
    res.json(await presentSchedule(req.params.id));
  }),
);

scheduleRouter.post(
  '/schedules/:id/price/clear',
  asyncRoute(async (req, res) => {
    const actor = req.staff!.id;
    await prisma.$transaction(async (tx) => {
      await lockSchedule(tx, req.params.id);
      const schedule = await tx.workSchedule.findUnique({
        where: { id: req.params.id },
        include: { prices: { orderBy: { createdAt: 'asc' } } },
      });
      if (!schedule) throw new HttpError(404, 'Schedule not found.');
      const reversal = planClearPrice(schedule.pricingMode, storedPrices(schedule.prices));
      await tx.taskPriceEntry.create({
        data: {
          scheduleId: schedule.id,
          amount: reversal.amount,
          kind: 'REVERSAL',
          reversesEntryId: reversal.reversesEntryId,
          ...stampCreate(actor),
        },
      });
      await tx.workSchedule.update({
        where: { id: schedule.id },
        data: { pricingMode: 'NONE', ...stampUpdate(actor) },
      });
    });
    res.json(await presentSchedule(req.params.id));
  }),
);
