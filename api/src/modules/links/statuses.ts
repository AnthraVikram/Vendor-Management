import type { MilestoneStatus } from '@prisma/client';
import { prisma } from '../../db';
import { assignmentStatus, type AssignmentStatus } from '../../lib/assignment-status';
import { fromDateColumn, todayInIndia } from '../../lib/india-date';
import { milestoneProgress, milestoneStatus, overdueDays, type Progress } from '../../lib/milestone-status';

// VM-004-FR-006, FR-007, FR-011: per (vendor, project) pair, the vendor's assignment status and the milestones it is
// responsible for, from its current responsibility on non-archived milestones. Status, progress and overdue are VM-002's
// functions; Firm team and unassigned milestones have no vendor rows, so they count for no vendor.

export interface ResponsibleMilestone {
  id: string;
  name: string;
  target_date: string | null;
  status: MilestoneStatus;
  progress: Progress;
  overdue_days: number | null;
}

export interface LinkStatus {
  status: AssignmentStatus;
  milestones: ResponsibleMilestone[];
}

export async function assignmentStatuses(where: { vendorId: string } | { projectId: string }): Promise<(vendorId: string, projectId: string) => LinkStatus> {
  const rows = await prisma.milestoneVendor.findMany({
    where: {
      removedAt: null,
      milestone: { archived: false, ...('projectId' in where ? { projectId: where.projectId } : {}) },
      ...('vendorId' in where ? { vendorId: where.vendorId } : {}),
    },
    select: {
      vendorId: true,
      milestone: { select: { id: true, name: true, projectId: true, targetDate: true, tasks: { select: { status: true, archived: true } } } },
    },
  });
  const today = todayInIndia();
  const byPair = new Map<string, ResponsibleMilestone[]>();
  for (const { vendorId, milestone } of rows) {
    const status = milestoneStatus(milestone.tasks);
    const targetDate = milestone.targetDate ? fromDateColumn(milestone.targetDate) : null;
    const key = `${vendorId}:${milestone.projectId}`;
    const list = byPair.get(key) ?? [];
    list.push({ id: milestone.id, name: milestone.name, target_date: targetDate, status, progress: milestoneProgress(milestone.tasks), overdue_days: overdueDays(targetDate, status, today) });
    byPair.set(key, list);
  }
  for (const list of byPair.values()) {
    // Nearest target date first, undated last, as the board orders them (VM-002-FR-032).
    list.sort((a, b) => (a.target_date ?? '9999-12-31').localeCompare(b.target_date ?? '9999-12-31') || a.name.localeCompare(b.name));
  }
  return (vendorId, projectId) => {
    const milestones = byPair.get(`${vendorId}:${projectId}`) ?? [];
    return { status: assignmentStatus(milestones.map((m) => ({ status: m.status, overdue: m.overdue_days !== null }))), milestones };
  };
}
