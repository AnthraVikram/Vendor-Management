import type { MilestoneResponsibleKind, ProjectStatus } from '@prisma/client';
import { Router } from 'express';
import { prisma } from '../../db';
import { presentSummary } from '../../lib/dashboard-summary';
import { deadlineGroup } from '../../lib/deadline-groups';
import { currentMonthInIndia, fromDateColumn, toDateColumn, todayInIndia } from '../../lib/india-date';
import { milestoneProgress, milestoneStatus, overdueDays } from '../../lib/milestone-status';
import { moneyString } from '../../lib/money';
import { ADVANCE_VIEWERS } from '../../lib/permissions';
import { verifiedAdvanceWhere } from '../../lib/finance-state';
import { asyncRoute } from '../async-route';
import { vendorsOf } from '../milestones/shared';
import { figuresInclude, projectFigures } from '../projects/figures';
import { isInProgress } from '../projects/routes';
import { feedRouter } from './feeds';

export const dashboardRouter = Router();

// VM-004-FR-034: the three bottom panels page through their own routes.
dashboardRouter.use(feedRouter);

// The dashboard's responsible party (FR-019): each vendor, "Firm team" or "None".
function responsibleLabel(kind: MilestoneResponsibleKind, vendors: { name: string }[]): string {
  if (kind === 'FIRM_TEAM') return 'Firm team';
  if (kind === 'VENDORS' && vendors.length > 0) return vendors.map((vendor) => vendor.name).join(', ');
  return 'None';
}

// VM-004 (FR-019, FR-020, FR-022, FR-032): every open milestone on an active project with its target-date group, and the
// projects needing attention. Status, progress and overdue are VM-002's (SC-004). The browser groups, filters and sorts
// the milestones; there are no task dates and no Missing update list (VM-002-FR-036).
dashboardRouter.get(
  '/dashboard',
  asyncRoute(async (_req, res) => {
    const today = todayInIndia();
    const [milestones, activeProjects] = await Promise.all([
      prisma.milestone.findMany({
        where: { archived: false, project: { archived: false } },
        include: {
          project: { select: { id: true, name: true } },
          vendors: { where: { removedAt: null }, include: { vendor: { select: { id: true, name: true, archived: true } } } },
          tasks: { select: { status: true, archived: true, statusChanges: { orderBy: { createdAt: 'desc' }, take: 1, select: { createdAt: true } } } },
        },
      }),
      prisma.project.findMany({ where: { archived: false }, select: { id: true, name: true, status: true, archived: true, expectedCompletionDate: true, ...figuresInclude } }),
    ]);

    const rows = milestones
      .map((milestone) => {
        const status = milestoneStatus(milestone.tasks);
        const targetDate = milestone.targetDate ? fromDateColumn(milestone.targetDate) : null;
        const vendors = vendorsOf(milestone);
        // FR-020: the most recent task status change in the milestone, for the "most recent task change" sort.
        const changes = milestone.tasks.flatMap((task) => task.statusChanges.map((change) => change.createdAt.getTime()));
        return {
          id: milestone.id,
          name: milestone.name,
          target_date: targetDate,
          status,
          progress: milestoneProgress(milestone.tasks),
          overdue_days: overdueDays(targetDate, status, today),
          group: targetDate ? deadlineGroup(targetDate, today) : null,
          project: milestone.project,
          responsible: { kind: milestone.responsibleKind, vendors, label: responsibleLabel(milestone.responsibleKind, vendors) },
          last_task_change_at: changes.length > 0 ? new Date(Math.max(...changes)).toISOString() : null,
        };
      })
      // An open milestone is one whose status is not Completed (spec, Dashboard).
      .filter((row) => row.status !== 'COMPLETED')
      .sort((a, b) => (a.target_date ?? '9999-12-31').localeCompare(b.target_date ?? '9999-12-31') || a.project.name.localeCompare(b.project.name) || a.name.localeCompare(b.name));

    // FR-022: active projects that are Delayed, or Ongoing with an overdue milestone, each once with every reason.
    const attentionProjects = activeProjects
      .map((project) => ({ project, figures: projectFigures(project, today) }))
      .filter(({ figures }) => figures.reasons.length > 0)
      .sort(
        (a, b) =>
          Number(b.figures.health === 'DELAYED') - Number(a.figures.health === 'DELAYED') ||
          b.figures.overdue_count - a.figures.overdue_count ||
          a.project.name.localeCompare(b.project.name),
      )
      .map(({ project, figures }) => ({
        id: project.id,
        name: project.name,
        health: figures.health,
        progress: figures.progress,
        overdue_count: figures.overdue_count,
        reasons: figures.reasons,
      }));

    res.json({ today, milestones: rows, attention_projects: attentionProjects });
  }),
);

// Count and money tiles (FR-023 to FR-026). Worked out on every request, so they reflect every saved change.
dashboardRouter.get(
  '/dashboard/summary',
  asyncRoute(async (req, res) => {
    const role = req.staff!.role;
    const [vendorsActive, byStatus, projectsArchived] = await Promise.all([
      prisma.vendor.count({ where: { archived: false } }),
      prisma.project.groupBy({ by: ['status'], where: { archived: false }, _count: { _all: true } }),
      prisma.project.count({ where: { archived: true } }),
    ]);
    const projects: Record<ProjectStatus, number> = { PLANNED: 0, ACTIVE: 0, ON_HOLD: 0, COMPLETED: 0 };
    for (const row of byStatus) projects[row.status] = row._count._all;

    let advances = null;
    if (ADVANCE_VIEWERS.includes(role)) {
      // Covers every project, archived included. A reversal removes its advance from the month it was received in.
      const month = currentMonthInIndia();
      const [standing, received] = await Promise.all([
        // Feature 006 FR-015: verified, unreversed Advances only.
        prisma.clientAdvance.aggregate({ where: verifiedAdvanceWhere, _sum: { amount: true } }),
        prisma.clientAdvance.aggregate({
          where: { ...verifiedAdvanceWhere, receivedOn: { gte: toDateColumn(month.start), lt: toDateColumn(month.end) } },
          _sum: { amount: true },
        }),
      ]);
      advances = {
        standingTotal: moneyString(standing._sum.amount ?? 0),
        receivedThisMonth: moneyString(received._sum.amount ?? 0),
        month: month.label,
      };
    }
    res.json(presentSummary(role, { vendorsActive, projects, projectsArchived, advances }));
  }),
);

// The business overview counts (FR-023) and the project progress list (FR-026), worked out on every request from VM-002
// progress. Recently updated projects and the recent-changes feed are paged by their own routes (FR-034, feeds.ts).
const PROGRESS_LIMIT = 10;

dashboardRouter.get(
  '/dashboard/overview',
  asyncRoute(async (_req, res) => {
    const today = todayInIndia();
    const [vendorsAll, vendorsArchived, projectsArchived, openProjects] = await Promise.all([
      prisma.vendor.count(),
      prisma.vendor.count({ where: { archived: true } }),
      prisma.project.count({ where: { archived: true } }),
      prisma.project.findMany({
        where: { archived: false },
        select: { id: true, name: true, status: true, archived: true, expectedCompletionDate: true, ...figuresInclude },
        orderBy: { name: 'asc' },
      }),
    ]);
    const figures = openProjects.map((project) => ({ project, figures: projectFigures(project, today) }));
    const progress = figures
      .filter(({ project, figures: f }) => project.status !== 'COMPLETED' && f.progress.total > 0)
      .map(({ project, figures: f }) => ({
        id: project.id,
        name: project.name,
        status: project.status,
        health: f.health,
        done: f.progress.done,
        total: f.progress.total,
        percent: f.progress.percent,
      }))
      .sort((a, b) => a.percent - b.percent || a.name.localeCompare(b.name))
      .slice(0, PROGRESS_LIMIT);

    res.json({
      counts: {
        vendors_all: vendorsAll,
        vendors_archived: vendorsArchived,
        projects_not_archived: openProjects.length,
        projects_in_progress: figures.filter(({ project, figures: f }) => isInProgress(project, f.progress)).length,
        projects_archived: projectsArchived,
      },
      // VM-004-FR-035: the health chart redraws FR-017 health over non-archived projects, the same figure each project shows.
      health: {
        ONGOING: figures.filter(({ figures: f }) => f.health === 'ONGOING').length,
        DELAYED: figures.filter(({ figures: f }) => f.health === 'DELAYED').length,
        COMPLETED: figures.filter(({ figures: f }) => f.health === 'COMPLETED').length,
      },
      progress,
    });
  }),
);
