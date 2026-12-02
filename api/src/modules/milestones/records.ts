import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../../db';
import { stampCreate } from '../../lib/audit';
import { HttpError } from '../../lib/http';
import { asyncRoute } from '../async-route';
import { assertMilestoneWritable, assertProjectWritable, assertTaskWritable, loadProject, person } from './shared';

// VM-002 T025, T026: delays and coordination issues at project, milestone or task level (FR-054 to FR-060). Both are
// append-only: there is no edit or delete route, and a correction is a new record. Nothing here writes a vendor note.

const named = { select: { id: true, name: true } } as const;
export const recordInclude = {
  createdBy: person,
  milestone: named,
  task: { select: { id: true, name: true, milestone: named } },
  // A legacy record stays on its timeline item; it is shown on the milestone or task made from that item (research R-04).
  timelineItem: { select: { id: true, name: true, milestone: named, task: { select: { id: true, name: true, milestone: named } } } },
} as const;

type Named = { id: string; name: string };
type RecordRow = {
  id: string;
  projectId: string;
  createdAt: Date;
  createdBy: Named;
  milestone: Named | null;
  task: (Named & { milestone: Named | null }) | null;
  timelineItem: (Named & { milestone: Named | null; task: (Named & { milestone: Named | null }) | null }) | null;
};

// Where a record is shown: a task (with its milestone), a milestone, or the project. `earlier_record` names the legacy
// timeline record it was made on, when there is one.
function targetOf(row: RecordRow) {
  const task = row.task ?? row.timelineItem?.task ?? null;
  const milestone = task ? task.milestone : (row.milestone ?? row.timelineItem?.milestone ?? null);
  return {
    level: task ? ('TASK' as const) : milestone ? ('MILESTONE' as const) : ('PROJECT' as const),
    task: task ? { id: task.id, name: task.name } : null,
    milestone,
    earlier_record: row.timelineItem ? { id: row.timelineItem.id, name: row.timelineItem.name } : null,
  };
}

export function presentDelay(row: RecordRow & { reason: string }) {
  return { id: row.id, project_id: row.projectId, reason: row.reason, ...targetOf(row), created_at: row.createdAt.toISOString(), created_by: row.createdBy };
}

export function presentIssue(row: RecordRow & { description: string; vendors: { vendor: { id: string; name: string; archived: boolean } }[] }) {
  return {
    id: row.id,
    project_id: row.projectId,
    description: row.description,
    vendors: row.vendors.map((link) => link.vendor).sort((a, b) => a.name.localeCompare(b.name)),
    ...targetOf(row),
    created_at: row.createdAt.toISOString(),
    created_by: row.createdBy,
  };
}

const target = {
  milestone_id: z.string().uuid('Choose a milestone from this project.').nullable().optional(),
  task_id: z.string().uuid('Choose a task from this project.').nullable().optional(),
};
const oneTarget = (body: { milestone_id?: string | null; task_id?: string | null }) => !(body.milestone_id && body.task_id);
const oneTargetMessage = { message: 'Record it against a milestone or a task, not both.', path: ['task_id'] };

const delaySchema = z
  .object({ reason: z.string({ required_error: 'Reason is required.' }).trim().min(1, 'Reason is required.'), ...target })
  .strict()
  .refine(oneTarget, oneTargetMessage);
const issueSchema = z
  .object({
    description: z.string({ required_error: 'Description is required.' }).trim().min(1, 'Description is required.'),
    vendor_ids: z.array(z.string().uuid('Choose vendors linked to this project.')).optional(),
    ...target,
  })
  .strict()
  .refine(oneTarget, oneTargetMessage);

async function checkTarget(projectId: string, body: { milestone_id?: string | null; task_id?: string | null }) {
  if (body.milestone_id) {
    const milestone = await prisma.milestone.findUnique({ where: { id: body.milestone_id } });
    if (!milestone || milestone.projectId !== projectId) throw new HttpError(409, 'That milestone belongs to another project.', { code: 'MILESTONE_NOT_ON_PROJECT' });
    assertMilestoneWritable(milestone);
    return { milestoneId: milestone.id, taskId: null };
  }
  if (body.task_id) {
    const task = await prisma.task.findUnique({ where: { id: body.task_id }, include: { milestone: true } });
    if (!task || task.projectId !== projectId) throw new HttpError(409, 'That task belongs to another project.', { code: 'TASK_NOT_ON_PROJECT' });
    if (task.milestone) assertMilestoneWritable(task.milestone);
    assertTaskWritable(task);
    return { milestoneId: null, taskId: task.id };
  }
  return { milestoneId: null, taskId: null };
}

export const recordRouter = Router();

recordRouter.post(
  '/projects/:projectId/delays',
  asyncRoute(async (req, res) => {
    const project = await loadProject(req.params.projectId);
    assertProjectWritable(project);
    const body = delaySchema.parse(req.body);
    const at = await checkTarget(project.id, body);
    const delay = await prisma.delay.create({
      data: { projectId: project.id, ...at, reason: body.reason, ...stampCreate(req.staff!.id) },
      include: recordInclude,
    });
    res.status(201).json(presentDelay(delay));
  }),
);

recordRouter.post(
  '/projects/:projectId/coordination-issues',
  asyncRoute(async (req, res) => {
    const project = await loadProject(req.params.projectId);
    assertProjectWritable(project);
    const body = issueSchema.parse(req.body);
    const at = await checkTarget(project.id, body);
    const vendorIds = [...new Set(body.vendor_ids ?? [])];
    if (vendorIds.length > 0) {
      const links = await prisma.vendorProjectLink.findMany({ where: { projectId: project.id, vendorId: { in: vendorIds }, removedAt: null }, select: { vendorId: true } });
      const linked = new Set(links.map((link) => link.vendorId));
      const missing = vendorIds.filter((id) => !linked.has(id));
      if (missing.length > 0) {
        throw new HttpError(409, 'Every named vendor must be linked to this project.', { code: 'VENDOR_NOT_LINKED', extra: { vendor_ids: missing } });
      }
    }
    const actor = req.staff!.id;
    const issue = await prisma.coordinationIssue.create({
      data: {
        projectId: project.id,
        ...at,
        description: body.description,
        ...stampCreate(actor),
        vendors: { create: vendorIds.map((vendorId) => ({ vendorId, ...stampCreate(actor) })) },
      },
      include: { ...recordInclude, vendors: { include: { vendor: { select: { id: true, name: true, archived: true } } } } },
    });
    res.status(201).json(presentIssue(issue));
  }),
);
