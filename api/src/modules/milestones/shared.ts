import type { MilestoneResponsibleKind, MilestoneStatus, Prisma, TaskStatus } from '@prisma/client';
import { z } from 'zod';
import { prisma } from '../../db';
import { stampCreate } from '../../lib/audit';
import { HttpError } from '../../lib/http';
import { fromDateColumn } from '../../lib/india-date';
import { milestoneProgress, milestoneStatus, overdueDays, type Progress } from '../../lib/milestone-status';

// VM-002 shared rules: archive checks, row locks, the automatic milestone-status record (T005) and the presented shapes.

const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/;
const isCalendarDate = (value: string) => {
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
};

export const targetDateField = z
  .string({ invalid_type_error: 'Target date must be a date.' })
  .regex(DATE_PATTERN, 'Target date must be a date (YYYY-MM-DD).')
  .refine(isCalendarDate, 'Target date must be a real calendar date.')
  .nullable();

export const nameField = z.string({ required_error: 'Name is required.', invalid_type_error: 'Name is required.' }).trim().min(1, 'Name is required.');
export const descriptionField = z
  .string()
  .trim()
  .nullable()
  .transform((value) => (value ? value : null));

export async function loadProject(projectId: string, client: Prisma.TransactionClient = prisma) {
  const project = await client.project.findUnique({ where: { id: projectId } });
  if (!project) throw new HttpError(404, 'Project not found.');
  return project;
}

export function assertProjectWritable(project: { archived: boolean }): void {
  if (project.archived) {
    throw new HttpError(409, 'This project is archived. Its milestones and tasks are read-only until it is restored.', { code: 'PROJECT_ARCHIVED' });
  }
}

export function assertMilestoneWritable(milestone: { archived: boolean }): void {
  if (milestone.archived) {
    throw new HttpError(409, 'This milestone is archived. Restore it before changing it or its tasks.', { code: 'MILESTONE_ARCHIVED' });
  }
}

export function assertTaskWritable(task: { archived: boolean }): void {
  if (task.archived) throw new HttpError(409, 'This task is archived. Restore it first.', { code: 'TASK_ARCHIVED' });
}

// Row locks, always milestones first (in id order) and then the task, so concurrent changes run one at a time.
export async function lockMilestones(tx: Prisma.TransactionClient, ids: string[]): Promise<void> {
  for (const id of [...new Set(ids)].sort()) {
    await tx.$queryRaw`SELECT id FROM milestones WHERE id = ${id}::uuid FOR UPDATE`;
  }
}

export async function lockTask(tx: Prisma.TransactionClient, id: string): Promise<void> {
  await tx.$queryRaw`SELECT id FROM tasks WHERE id = ${id}::uuid FOR UPDATE`;
}

async function derivedStatus(tx: Prisma.TransactionClient, milestoneId: string): Promise<MilestoneStatus> {
  const tasks = await tx.task.findMany({ where: { milestoneId }, select: { status: true, archived: true } });
  return milestoneStatus(tasks);
}

// T005 (FR-026, FR-028; research R-03): runs a change to a milestone's task set or task statuses with the milestones
// locked, and records every derived status change it causes, marked automatic, with the triggering task and the actor.
export async function withMilestoneSync<T>(
  tx: Prisma.TransactionClient,
  input: { milestoneIds: (string | null | undefined)[]; actorId: string; triggerTaskId: () => string | null },
  change: () => Promise<T>,
): Promise<T> {
  const ids = [...new Set(input.milestoneIds.filter((id): id is string => Boolean(id)))].sort();
  await lockMilestones(tx, ids);
  const before = new Map<string, MilestoneStatus>();
  for (const id of ids) before.set(id, await derivedStatus(tx, id));
  const result = await change();
  for (const id of ids) {
    const after = await derivedStatus(tx, id);
    if (after !== before.get(id)) {
      await tx.milestoneStatusChange.create({
        data: { milestoneId: id, oldStatus: before.get(id)!, newStatus: after, triggerTaskId: input.triggerTaskId(), automatic: true, ...stampCreate(input.actorId) },
      });
    }
  }
  return result;
}

export const person = { select: { id: true, name: true } } as const;
const currentVendors = { where: { removedAt: null }, include: { vendor: { select: { id: true, name: true, archived: true } } } } as const;

export const milestoneInclude = {
  vendors: currentVendors,
  tasks: { orderBy: [{ createdAt: 'asc' }, { name: 'asc' }] },
  createdBy: person,
  updatedBy: person,
} satisfies Prisma.MilestoneInclude;

export type MilestoneRow = Prisma.MilestoneGetPayload<{ include: typeof milestoneInclude }>;
type TaskRow = { id: string; projectId: string; milestoneId: string | null; name: string; description: string | null; status: TaskStatus; archived: boolean; createdAt: Date; updatedAt: Date };
export type VendorRef = { id: string; name: string; archived: boolean };
export type Responsible = { kind: MilestoneResponsibleKind; vendors: VendorRef[] };

export function vendorsOf(milestone: { vendors: { vendor: VendorRef }[] }): VendorRef[] {
  return milestone.vendors.map((row) => row.vendor).sort((a, b) => a.name.localeCompare(b.name));
}

export function responsibleLabel(kind: MilestoneResponsibleKind, vendors: { name: string }[]): string {
  if (kind === 'FIRM_TEAM') return 'Firm team';
  if (kind === 'VENDORS' && vendors.length > 0) return vendors.map((vendor) => vendor.name).sort((a, b) => a.localeCompare(b)).join(', ');
  return 'No responsible party';
}

// FR-015: a task shows its milestone's responsibility; a standalone task is the Firm team's.
export function presentTask(task: TaskRow, responsible: Responsible | null) {
  return {
    id: task.id,
    project_id: task.projectId,
    milestone_id: task.milestoneId,
    name: task.name,
    description: task.description,
    status: task.status,
    archived: task.archived,
    responsible: responsible ?? { kind: 'FIRM_TEAM' as const, vendors: [] },
    created_at: task.createdAt.toISOString(),
    updated_at: task.updatedAt.toISOString(),
  };
}

export function presentMilestone(milestone: MilestoneRow, today: string) {
  const status = milestoneStatus(milestone.tasks);
  const targetDate = milestone.targetDate ? fromDateColumn(milestone.targetDate) : null;
  const vendors = vendorsOf(milestone);
  const responsible: Responsible = { kind: milestone.responsibleKind, vendors };
  const progress: Progress = milestoneProgress(milestone.tasks);
  return {
    id: milestone.id,
    project_id: milestone.projectId,
    name: milestone.name,
    description: milestone.description,
    target_date: targetDate,
    status,
    progress,
    overdue_days: milestone.archived ? null : overdueDays(targetDate, status, today),
    responsible_kind: milestone.responsibleKind,
    vendors,
    archived: milestone.archived,
    legacy_timeline_item_id: milestone.legacyTimelineItemId,
    tasks: milestone.tasks.filter((task) => !task.archived).map((task) => presentTask(task, responsible)),
    created_at: milestone.createdAt.toISOString(),
    created_by: milestone.createdBy,
    updated_at: milestone.updatedAt.toISOString(),
    updated_by: milestone.updatedBy,
  };
}

export async function loadMilestone(id: string, client: Prisma.TransactionClient = prisma) {
  const milestone = await client.milestone.findUnique({ where: { id }, include: { ...milestoneInclude, project: true } });
  if (!milestone) throw new HttpError(404, 'Milestone not found.');
  return milestone;
}
