// Project health (VM-004-FR-017), the attention reasons (FR-022) and the after-completion marker kept for VM-002's read-only
// earlier timeline records (SET-31: never shown on a VM-004 screen). Progress is VM-002's projectProgress. Nothing is stored.

export type ProjectHealth = 'COMPLETED' | 'DELAYED' | 'ONGOING';

export type AttentionReason = { type: 'PAST_EXPECTED_COMPLETION' } | { type: 'OVERDUE_MILESTONES'; count: number };

type ItemStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'DONE';

// Overdue milestones never change health (FR-017): they are shown by the overdue count, not as Delayed.
export function projectHealth(project: { status: string; expectedCompletionDate: string | null; today: string }): ProjectHealth {
  if (project.status === 'COMPLETED') return 'COMPLETED';
  if (project.expectedCompletionDate !== null && project.expectedCompletionDate < project.today) return 'DELAYED';
  return 'ONGOING';
}

export function isAfterCompletion(
  item: { status: ItemStatus; archived: boolean; deadline: string },
  expectedCompletionDate: string | null,
): boolean {
  if (expectedCompletionDate === null || item.archived || item.status === 'DONE') return false;
  return item.deadline > expectedCompletionDate;
}

export function attentionReasons(project: { health: ProjectHealth; overdueCount: number; archived: boolean }): AttentionReason[] {
  if (project.archived || project.health === 'COMPLETED') return [];
  const reasons: AttentionReason[] = [];
  if (project.health === 'DELAYED') reasons.push({ type: 'PAST_EXPECTED_COMPLETION' });
  if (project.overdueCount > 0) reasons.push({ type: 'OVERDUE_MILESTONES', count: project.overdueCount });
  return reasons;
}
