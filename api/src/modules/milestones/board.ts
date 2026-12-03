import { prisma } from '../../db';
import { todayInIndia } from '../../lib/india-date';
import { projectProgress } from '../../lib/milestone-status';
import { presentDelay, presentIssue, recordInclude } from './records';
import { loadProject, milestoneInclude, person, presentMilestone, presentTask, vendorsOf } from './shared';

// VM-002 T012 (research R-05): one load for the board and the list/timeline view. Milestones come in target-date
// order, undated after (FR-032); status, progress and overdue are derived on read (FR-025, FR-029, FR-033, FR-038).
export async function buildBoard(projectId: string) {
  const project = await loadProject(projectId);
  const today = todayInIndia();
  const [milestones, standalone, allTasks, changes, delays, issues] = await Promise.all([
    prisma.milestone.findMany({
      where: { projectId },
      include: milestoneInclude,
      orderBy: [{ targetDate: { sort: 'asc', nulls: 'last' } }, { createdAt: 'asc' }, { name: 'asc' }],
    }),
    prisma.task.findMany({ where: { projectId, milestoneId: null }, orderBy: [{ createdAt: 'asc' }, { name: 'asc' }] }),
    prisma.task.findMany({ where: { projectId }, select: { status: true, archived: true, milestone: { select: { archived: true } } } }),
    prisma.taskStatusChange.findMany({
      where: { task: { projectId }, source: 'STAFF' },
      include: { task: { select: { id: true, name: true } }, createdBy: person },
      orderBy: { seq: 'desc' },
      take: 5,
    }),
    prisma.delay.findMany({ where: { projectId }, include: recordInclude, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] }),
    prisma.coordinationIssue.findMany({ where: { projectId }, include: { ...recordInclude, vendors: { include: { vendor: { select: { id: true, name: true, archived: true } } } } }, orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] }),
  ]);

  const presented = milestones.map((milestone) => presentMilestone(milestone, today));
  const active = presented.filter((milestone) => !milestone.archived);
  const progress = projectProgress(allTasks.map((task) => ({ status: task.status, archived: task.archived, milestoneArchived: task.milestone ? task.milestone.archived : null })));
  const archivedTasks = [
    ...milestones.flatMap((milestone) =>
      milestone.tasks.filter((task) => task.archived).map((task) => ({ ...presentTask(task, { kind: milestone.responsibleKind, vendors: vendorsOf(milestone) }), milestone_name: milestone.name })),
    ),
    ...standalone.filter((task) => task.archived).map((task) => ({ ...presentTask(task, null), milestone_name: null })),
  ];

  return {
    project: {
      id: project.id,
      name: project.name,
      status: project.status,
      archived: project.archived,
      expected_completion_date: project.expectedCompletionDate ? project.expectedCompletionDate.toISOString().slice(0, 10) : null,
    },
    today,
    progress,
    summary: {
      milestones_total: active.length,
      milestones_completed: active.filter((milestone) => milestone.status === 'COMPLETED').length,
      overdue_milestones: active.filter((milestone) => milestone.overdue_days !== null).length,
      tasks_total: progress.total,
      tasks_done: progress.done,
    },
    milestones: active,
    archived_milestones: presented.filter((milestone) => milestone.archived),
    standalone_tasks: standalone.filter((task) => !task.archived).map((task) => presentTask(task, null)),
    archived_tasks: archivedTasks,
    recent_changes: changes.map((change) => ({
      id: change.id,
      task: change.task,
      old_status: change.oldStatus,
      new_status: change.newStatus,
      created_at: change.createdAt.toISOString(),
      created_by: change.createdBy,
    })),
    delays: delays.map(presentDelay),
    coordination_issues: issues.map(presentIssue),
  };
}
