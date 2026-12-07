import { Prisma } from '@prisma/client';
import { Router } from 'express';
import { prisma } from '../../db';
import { decodeCursor, encodeCursor, FEED_PAGE_SIZE, type Cursor } from '../../lib/feed-cursor';
import { historyAuthor } from '../../lib/history';
import { todayInIndia } from '../../lib/india-date';
import { ADVANCE_VIEWERS } from '../../lib/permissions';
import { asyncRoute } from '../async-route';
import { presentDelay, presentIssue, recordInclude } from '../milestones/records';
import { figuresInclude, projectFigures } from '../projects/figures';

// VM-004-FR-034 (FR-021, FR-026; SET-32, SET-33): the three bottom dashboard panels, each paged newest first by an
// opaque keyset cursor, so pages never repeat or skip a record. Delays, issues and history are append-only with fixed
// creation times: a newer record sorts before the cursor and waits for the next load. Recently updated projects can
// change, so the first page fixes `as_of` and later pages leave out any project changed after it. Visibility is the same as before: active projects only, and financial activity only for the roles
// VM-006 allows, never with an amount.

export const feedRouter = Router();

function page<T>(rows: T[], cursorOf: (row: T) => Cursor) {
  const items = rows.slice(0, FEED_PAGE_SIZE);
  const more = rows.length > FEED_PAGE_SIZE;
  return { items, next_cursor: more ? encodeCursor(cursorOf(items[items.length - 1])) : null };
}

const asOfOf = (cursor: Cursor | undefined) => (cursor ? cursor.as_of : new Date().toISOString());

// ---------------------------------------------------------------- delays and coordination issues (FR-021)

// Order: newest first; at the same instant a delay (rank 1) before an issue (rank 0); then id, descending.
function afterCursor(cursor: Cursor | undefined, rank: 0 | 1): Prisma.DelayWhereInput {
  if (!cursor) return {};
  const at = new Date(cursor.at);
  const sameInstant = rank < cursor.rank! ? [{ createdAt: at }] : rank === cursor.rank ? [{ createdAt: at, id: { lt: cursor.id } }] : [];
  return { OR: [{ createdAt: { lt: at } }, ...sameInstant] };
}

const visibleRecord = { project: { archived: false }, OR: [{ timelineItemId: null }, { timelineItem: { archived: false } }] };
const newest = [{ createdAt: 'desc' as const }, { id: 'desc' as const }];
const projectNamed = { project: { select: { id: true, name: true } } } as const;

feedRouter.get(
  '/dashboard/feeds/delays-issues',
  asyncRoute(async (req, res) => {
    const cursor = decodeCursor(req.query.cursor, 'delays-issues');
    const asOf = asOfOf(cursor);
    const [delays, issues] = await Promise.all([
      prisma.delay.findMany({ where: { AND: [visibleRecord, afterCursor(cursor, 1)] }, include: { ...recordInclude, ...projectNamed }, orderBy: newest, take: FEED_PAGE_SIZE + 1 }),
      prisma.coordinationIssue.findMany({
        where: { AND: [visibleRecord, afterCursor(cursor, 0) as Prisma.CoordinationIssueWhereInput] },
        include: { ...recordInclude, ...projectNamed, vendors: { include: { vendor: { select: { id: true, name: true, archived: true } } } } },
        orderBy: newest,
        take: FEED_PAGE_SIZE + 1,
      }),
    ]);
    const rows = [
      ...delays.map((row) => ({ rank: 1 as const, at: row.createdAt, item: { kind: 'DELAY' as const, text: row.reason, project: row.project, vendors: [], ...presentDelay(row) } })),
      ...issues.map((row) => ({ rank: 0 as const, at: row.createdAt, item: { kind: 'COORDINATION_ISSUE' as const, text: row.description, project: row.project, ...presentIssue(row) } })),
    ].sort((a, b) => b.at.getTime() - a.at.getTime() || b.rank - a.rank || (a.item.id < b.item.id ? 1 : a.item.id > b.item.id ? -1 : 0));
    const result = page(rows, (row) => ({ feed: 'delays-issues', as_of: asOf, at: row.at.toISOString(), id: row.item.id, rank: row.rank }));
    res.json({ items: result.items.map((row) => row.item), next_cursor: result.next_cursor });
  }),
);

// ---------------------------------------------------------------- recent activity (FR-026, VM-006-FR-037)

// Feature 006 FR-039: Recent activity never exposes an amount for an entry added by client finance.
const AMOUNT_KEYS = ['verified_receipts', 'excess'];
function withoutAmounts(value: unknown): Record<string, unknown> {
  return Object.fromEntries(Object.entries((value ?? {}) as Record<string, unknown>).filter(([key]) => !key.includes('amount') && !AMOUNT_KEYS.includes(key)));
}

const activityInclude = {
  vendor: { select: { id: true, name: true } },
  project: { select: { id: true, name: true } },
  clientAdvance: { select: { receiptType: true, project: { select: { id: true, name: true } } } },
  clientQuotation: { select: { project: { select: { id: true, name: true } } } },
  clientPurchaseOrder: { select: { project: { select: { id: true, name: true } } } },
  createdBy: { select: { id: true, name: true } },
} satisfies Prisma.HistoryEntryInclude;

function presentActivity(entry: Prisma.HistoryEntryGetPayload<{ include: typeof activityInclude }>) {
  const base = { id: entry.id, action: entry.action };
  const stamp = { created_at: entry.createdAt.toISOString(), created_by: historyAuthor(entry) };
  if (entry.vendor || entry.project) {
    const target = entry.vendor ? { kind: 'vendor', id: entry.vendor.id, name: entry.vendor.name } : { kind: 'project', id: entry.project!.id, name: entry.project!.name };
    return { ...base, target, changes: entry.changes, details: entry.details, ...stamp };
  }
  // Feature 006 (FR-039, research R6). Feature 003 advance entries carry no record_status and keep their exact
  // existing shape; every other client-finance entry shows its captured status and no amount.
  const details = (entry.details ?? {}) as Record<string, unknown>;
  if (entry.clientAdvance && !('record_status' in details)) {
    const target = { kind: 'client_advance', id: entry.clientAdvance.project.id, name: entry.clientAdvance.project.name };
    return { ...base, target, changes: entry.changes, details: entry.details, ...stamp };
  }
  const project = (entry.clientAdvance ?? entry.clientQuotation ?? entry.clientPurchaseOrder)!.project;
  const kind = entry.clientAdvance
    ? entry.clientAdvance.receiptType === 'ADVANCE'
      ? 'client_advance'
      : 'client_receipt'
    : entry.clientQuotation
      ? 'client_quotation'
      : 'client_purchase_order';
  return {
    ...base,
    target: { kind, id: project.id, name: project.name },
    status: (details.record_status as string | undefined) ?? null,
    changes: withoutAmounts(entry.changes),
    details: withoutAmounts(details),
    ...stamp,
  };
}

feedRouter.get(
  '/dashboard/feeds/activity',
  asyncRoute(async (req, res) => {
    const cursor = decodeCursor(req.query.cursor, 'activity');
    const asOf = asOfOf(cursor);
    // Vendor and project history; client-finance entries only for roles that may see them (Feature 003 FR-017).
    const maySeeAdvances = ADVANCE_VIEWERS.includes(req.staff!.role);
    const entries = await prisma.historyEntry.findMany({
      where: {
        AND: [
          {
            OR: [
              { vendorId: { not: null } },
              { projectId: { not: null } },
              ...(maySeeAdvances ? [{ clientAdvanceId: { not: null } }, { clientQuotationId: { not: null } }, { clientPurchaseOrderId: { not: null } }] : []),
            ],
          },
          cursor ? { OR: [{ createdAt: { lt: new Date(cursor.at) } }, { createdAt: new Date(cursor.at), id: { lt: cursor.id } }] } : {},
        ],
      },
      include: activityInclude,
      orderBy: newest,
      take: FEED_PAGE_SIZE + 1,
    });
    const result = page(entries, (entry) => ({ feed: 'activity', as_of: asOf, at: entry.createdAt.toISOString(), id: entry.id }));
    res.json({ items: result.items.map(presentActivity), next_cursor: result.next_cursor });
  }),
);

// ---------------------------------------------------------------- recently updated projects (FR-026, SET-33)

type UpdatedRow = { id: string; name: string; status: string; updated_at: Date };

feedRouter.get(
  '/dashboard/feeds/recently-updated',
  asyncRoute(async (req, res) => {
    const cursor = decodeCursor(req.query.cursor, 'recently-updated');
    // Prisma keeps DateTime columns as UTC timestamps without a zone; parameters are compared as UTC too.
    const utc = (value: Date) => Prisma.sql`(${value.toISOString()}::timestamptz AT TIME ZONE 'UTC')`;
    // The newest change to each active project: the project, its sections and section assignments, its links, its
    // milestones and its tasks. A project changed after `as_of` is left out of later pages, so it is never repeated;
    // it appears at the top when the dashboard is next loaded. D-02: the first page has no upper bound and fixes `as_of`
    // as the newest change it saw, because stored change times come from a clock that can run ahead of the API's.
    const after = cursor
      ? Prisma.sql`HAVING MAX(c.at) <= ${utc(new Date(cursor.as_of))} AND (MAX(c.at) < ${utc(new Date(cursor.at))} OR (MAX(c.at) = ${utc(new Date(cursor.at))} AND (p.name > ${cursor.name ?? ''} OR (p.name = ${cursor.name ?? ''} AND p.id > ${cursor.id}::uuid))))`
      : Prisma.empty;
    const rows = await prisma.$queryRaw<UpdatedRow[]>`
      SELECT p.id, p.name, p.status::text AS status, MAX(c.at) AS updated_at
      FROM (
        SELECT id AS project_id, updated_at AS at FROM projects
        UNION ALL SELECT project_id, updated_at FROM project_sections
        UNION ALL SELECT s.project_id, a.updated_at FROM section_assignments a JOIN project_sections s ON s.id = a.section_id
        UNION ALL SELECT project_id, updated_at FROM vendor_project_links
        UNION ALL SELECT project_id, updated_at FROM milestones
        UNION ALL SELECT project_id, updated_at FROM tasks
      ) c
      JOIN projects p ON p.id = c.project_id AND p.archived = false
      GROUP BY p.id, p.name, p.status
      ${after}
      ORDER BY updated_at DESC, p.name ASC, p.id ASC
      LIMIT ${FEED_PAGE_SIZE + 1}`;
    const asOf = cursor ? cursor.as_of : (rows[0]?.updated_at.toISOString() ?? new Date().toISOString());
    const result = page(rows, (row) => ({ feed: 'recently-updated', as_of: asOf, at: row.updated_at.toISOString(), id: row.id, name: row.name }));
    // SET-33: each row carries the same VM-002 progress and FR-017 health the project overview shows, from the same call.
    const shown = await prisma.project.findMany({
      where: { id: { in: result.items.map((row) => row.id) } },
      select: { id: true, status: true, archived: true, expectedCompletionDate: true, ...figuresInclude },
    });
    const today = todayInIndia();
    const figuresById = new Map(shown.map((project) => [project.id, projectFigures(project, today)]));
    res.json({
      items: result.items.map((row) => {
        const figures = figuresById.get(row.id)!;
        return { id: row.id, name: row.name, status: row.status, updated_at: row.updated_at.toISOString(), progress: figures.progress, health: figures.health };
      }),
      next_cursor: result.next_cursor,
    });
  }),
);
