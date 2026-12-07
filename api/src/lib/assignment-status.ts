import type { MilestoneStatus } from '@prisma/client';

// VM-004-FR-011: worked out from the vendor's non-archived milestones on the project ("its milestones"), never stored.
// Milestone status is VM-002's (FR-025); overdue is VM-002's separate flag (FR-033), not a status.

export type AssignmentStatus = 'NO_MILESTONES' | 'NOT_STARTED' | 'IN_PROGRESS' | 'DELAYED' | 'COMPLETED';

export interface AssignmentMilestone {
  status: MilestoneStatus;
  overdue: boolean;
}

// The first rule that matches decides.
export function assignmentStatus(milestones: AssignmentMilestone[]): AssignmentStatus {
  if (milestones.length === 0) return 'NO_MILESTONES';
  if (milestones.some((milestone) => milestone.overdue)) return 'DELAYED';
  if (milestones.every((milestone) => milestone.status === 'COMPLETED')) return 'COMPLETED';
  if (milestones.some((milestone) => milestone.status !== 'NOT_STARTED')) return 'IN_PROGRESS';
  return 'NOT_STARTED';
}
