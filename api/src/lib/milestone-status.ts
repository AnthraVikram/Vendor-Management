import type { MilestoneStatus, TaskStatus } from '@prisma/client';
import { daysBetween, todayInIndia } from './india-date';

// VM-002: milestone status and progress are derived from non-archived tasks on every read, never stored or entered
// (FR-025, FR-029 to FR-031; SET-18, SET-19). Overdue is computed when displayed, in India Standard Time (FR-033 to FR-038).

type TaskLike = { status: TaskStatus; archived: boolean };
export type Progress = { done: number; total: number; percent: number };

function progressOf(tasks: { status: TaskStatus }[]): Progress {
  const done = tasks.filter((task) => task.status === 'DONE').length;
  return { done, total: tasks.length, percent: tasks.length === 0 ? 0 : Math.round((done / tasks.length) * 100) };
}

export function milestoneStatus(tasks: TaskLike[]): MilestoneStatus {
  const live = tasks.filter((task) => !task.archived);
  if (live.length === 0 || live.every((task) => task.status === 'NOT_STARTED')) return 'NOT_STARTED';
  return live.every((task) => task.status === 'DONE') ? 'COMPLETED' : 'IN_PROGRESS';
}

export function milestoneProgress(tasks: TaskLike[]): Progress {
  return progressOf(tasks.filter((task) => !task.archived));
}

// milestoneArchived is null for a standalone task.
export function projectProgress(tasks: (TaskLike & { milestoneArchived: boolean | null })[]): Progress {
  return progressOf(tasks.filter((task) => !task.archived && task.milestoneArchived !== true));
}

// Calendar days past the target date, or null when not overdue. `today` is an IST date (YYYY-MM-DD).
export function overdueDays(targetDate: string | null, status: MilestoneStatus, today: string): number | null {
  if (!targetDate || status === 'COMPLETED' || targetDate >= today) return null;
  return daysBetween(targetDate, today);
}

export function overdueOn(targetDate: string | null, status: MilestoneStatus, now: Date = new Date()): number | null {
  return overdueDays(targetDate, status, todayInIndia(now));
}

export const MILESTONE_STATUS_LABELS: Record<MilestoneStatus, string> = {
  NOT_STARTED: 'Not Started',
  IN_PROGRESS: 'In Progress',
  COMPLETED: 'Completed',
};

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  NOT_STARTED: 'Not Started',
  IN_PROGRESS: 'In Progress',
  DONE: 'Done',
};
