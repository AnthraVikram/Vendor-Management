import type { Prisma } from '@prisma/client';
import { addDays, fromDateColumn } from '../../lib/india-date';
import { milestoneProgress, milestoneStatus, overdueDays, projectProgress } from '../../lib/milestone-status';
import { attentionReasons, projectHealth } from '../../lib/project-health';
import { vendorsOf } from '../milestones/shared';

// VM-004 (FR-016 to FR-018, FR-022, FR-031): one place that turns a project and its VM-002 milestones and tasks into the
// figures the project directory, the project page and the dashboard show, so they always agree (SC-004). Status,
// progress and overdue come from VM-002's functions; nothing here is stored or calculated another way.

export const figuresInclude = {
  milestones: {
    where: { archived: false },
    select: {
      id: true,
      name: true,
      targetDate: true,
      responsibleKind: true,
      tasks: { select: { status: true, archived: true } },
      vendors: { where: { removedAt: null }, include: { vendor: { select: { id: true, name: true, archived: true } } } },
    },
  },
  tasks: { select: { status: true, archived: true, milestone: { select: { archived: true } } } },
} satisfies Prisma.ProjectInclude;

type FigureRow = Prisma.ProjectGetPayload<{ include: typeof figuresInclude }>;
type ProjectRow = Pick<FigureRow, 'status' | 'archived' | 'expectedCompletionDate' | 'milestones' | 'tasks'>;

// Non-archived milestones with their derived VM-002 status, progress and overdue days.
export function presentedMilestones(project: Pick<FigureRow, 'milestones'>, today: string) {
  return project.milestones.map((milestone) => {
    const status = milestoneStatus(milestone.tasks);
    const targetDate = milestone.targetDate ? fromDateColumn(milestone.targetDate) : null;
    return {
      id: milestone.id,
      name: milestone.name,
      target_date: targetDate,
      status,
      progress: milestoneProgress(milestone.tasks),
      overdue_days: overdueDays(targetDate, status, today),
      responsible_kind: milestone.responsibleKind,
      vendors: vendorsOf(milestone),
    };
  });
}

export function projectFigures(project: ProjectRow, today: string) {
  const expected = project.expectedCompletionDate ? fromDateColumn(project.expectedCompletionDate) : null;
  const open = presentedMilestones(project, today).filter((milestone) => milestone.status !== 'COMPLETED');
  const overdueCount = open.filter((milestone) => milestone.overdue_days !== null).length;
  const health = projectHealth({ status: project.status, expectedCompletionDate: expected, today });
  const targets = open.flatMap((milestone) => (milestone.target_date ? [milestone.target_date] : [])).sort();
  return {
    progress: projectProgress(project.tasks.map((task) => ({ status: task.status, archived: task.archived, milestoneArchived: task.milestone ? task.milestone.archived : null }))),
    overdue_count: overdueCount,
    // FR-031: the earliest target date among open milestones that have one, or none.
    next_deadline: targets[0] ?? null,
    health,
    reasons: attentionReasons({ health, overdueCount, archived: project.archived }),
  };
}

// The directory's "due in the next 7 days" filter: an open milestone with a target date from today to 7 days ahead.
export function hasMilestoneDueWithinWeek(project: Pick<FigureRow, 'milestones'>, today: string): boolean {
  const last = addDays(today, 7);
  return presentedMilestones(project, today).some((milestone) => milestone.status !== 'COMPLETED' && milestone.target_date !== null && milestone.target_date >= today && milestone.target_date <= last);
}

// FR-018: up to 5 open milestones with the nearest target dates, each opening that milestone on the board.
export function upcomingMilestones(project: Pick<FigureRow, 'milestones'>, today: string, limit = 5) {
  return presentedMilestones(project, today)
    .filter((milestone) => milestone.status !== 'COMPLETED' && milestone.target_date !== null)
    .sort((a, b) => a.target_date!.localeCompare(b.target_date!) || a.name.localeCompare(b.name))
    .slice(0, limit);
}
