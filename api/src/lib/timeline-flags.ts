import { addDays, daysBetween } from './india-date';

export type TimelineFlag =
  | { type: 'OVERDUE'; days_overdue: number }
  | { type: 'DUE_SOON' };

export interface FlagInput {
  status: 'NOT_STARTED' | 'IN_PROGRESS' | 'DONE';
  archived: boolean;
  deadline: string;
  lastUpdateOn: string | null;
}

// VM-004-FR-032 (VM-002-FR-036): no missing-update flag is raised anywhere; the former MISSING_UPDATE rule is removed.
const DUE_SOON_DAYS = 7;

export function flagsFor(item: FlagInput, today: string): TimelineFlag[] {
  if (item.archived) return [];
  const flags: TimelineFlag[] = [];
  if (item.status !== 'DONE') {
    if (item.deadline < today) {
      flags.push({ type: 'OVERDUE', days_overdue: daysBetween(item.deadline, today) });
    } else if (item.deadline <= addDays(today, DUE_SOON_DAYS)) {
      flags.push({ type: 'DUE_SOON' });
    }
  }
  return flags;
}
