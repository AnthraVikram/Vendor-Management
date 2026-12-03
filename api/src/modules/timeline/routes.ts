import { Router } from 'express';
import { prisma } from '../../db';
import { HttpError } from '../../lib/http';
import { fromDateColumn } from '../../lib/india-date';
import { isAfterCompletion } from '../../lib/project-health';
import { asyncRoute } from '../async-route';
import {
  delayInclude,
  issueInclude,
  itemDetailInclude,
  itemInclude,
  newestFirst,
  presentDateChange,
  presentDelay,
  presentIssue,
  presentItem,
  presentProgressUpdate,
  presentResponsibleChange,
} from './present';

// VM-002 T029 (contract; research R-04; SET-28, SET-30, DEC-33): the Feature 002 timeline is kept read-only. Its records
// stay readable here, with where each one now lives on the board, and feed the "Earlier timeline records" section of
// the Board and List and timeline views. Every legacy write is refused and points to the board; nothing is rewritten.

async function loadProject(projectId: string) {
  const project = await prisma.project.findUnique({ where: { id: projectId } });
  if (!project) throw new HttpError(404, 'Project not found.');
  return project;
}

export const LEGACY_READ_ONLY_MESSAGE =
  'The project timeline is now kept as read-only earlier records. Add and change work on the project Board, as milestones and tasks.';

function refuseLegacyWrite(): never {
  throw new HttpError(410, LEGACY_READ_ONLY_MESSAGE, { code: 'LEGACY_TIMELINE_READ_ONLY' });
}

export const timelineRouter = Router();

timelineRouter.get(
  '/projects/:projectId/timeline',
  asyncRoute(async (req, res) => {
    const project = await loadProject(req.params.projectId);
    const items = await prisma.timelineItem.findMany({
      where: { projectId: project.id },
      include: itemInclude,
      orderBy: [{ deadline: 'asc' }, { name: 'asc' }],
    });
    // FR-015b: open items due after the project's expected completion date are pointed out. Not a Feature 002 flag.
    const expected = project.expectedCompletionDate ? fromDateColumn(project.expectedCompletionDate) : null;
    res.json({
      project: { id: project.id, name: project.name, archived: project.archived },
      read_only: true,
      items: items
        .filter((item) => !item.archived)
        .map((item) => {
          const presented = presentItem(item);
          return { ...presented, after_project_completion: isAfterCompletion({ status: presented.status, archived: item.archived, deadline: presented.deadline }, expected) };
        }),
      archived_items: items.filter((item) => item.archived).map(presentItem),
      delays: (
        await prisma.delay.findMany({ where: { projectId: project.id }, include: delayInclude, orderBy: [...newestFirst] })
      ).map(presentDelay),
      coordination_issues: (
        await prisma.coordinationIssue.findMany({ where: { projectId: project.id }, include: issueInclude, orderBy: [...newestFirst] })
      ).map(presentIssue),
    });
  }),
);

timelineRouter.get(
  '/timeline-items/:id',
  asyncRoute(async (req, res) => {
    const found = await prisma.timelineItem.findUnique({ where: { id: req.params.id }, include: itemDetailInclude });
    if (!found) throw new HttpError(404, 'Timeline item not found.');
    res.json({
      ...presentItem(found),
      read_only: true,
      progress_updates: found.progressUpdates.map(presentProgressUpdate),
      date_changes: found.dateChanges.map(presentDateChange),
      responsible_changes: found.responsibleChanges.map(presentResponsibleChange),
      delays: (
        await prisma.delay.findMany({ where: { timelineItemId: found.id }, include: delayInclude, orderBy: [...newestFirst] })
      ).map(presentDelay),
      coordination_issues: (
        await prisma.coordinationIssue.findMany({ where: { timelineItemId: found.id }, include: issueInclude, orderBy: [...newestFirst] })
      ).map(presentIssue),
    });
  }),
);

for (const route of [
  ['post', '/projects/:projectId/timeline-items'],
  ['patch', '/timeline-items/:id'],
  ['post', '/timeline-items/:id/archive'],
  ['post', '/timeline-items/:id/restore'],
  ['post', '/timeline-items/:id/progress-updates'],
] as const) {
  timelineRouter[route[0]](
    route[1],
    asyncRoute(async () => refuseLegacyWrite()),
  );
}
