import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import { createCategory, createProject, createTimelineItem, createUser, createVendor, dayOffset, indiaNoon, insertProgressUpdate, linkVendor, resetDatabase, signIn } from '../helpers';

// VM-004 T020 (spec Dependencies; plan, Migrated data): the milestone views on data produced by VM-002's legacy
// migration. Runs on the guarded test database only: legacy rows are written as Feature 002 left them, then the VM-002
// migration's own SQL runs against them, as timeline-migration.test.ts does. No other database is touched.
const MIGRATION_SQL = fs.readFileSync(
  path.join(__dirname, '..', '..', 'prisma', 'migrations', '20261203120100_legacy_timeline_to_milestones', 'migration.sql'),
  'utf8',
);

describe('VM-004 views on migrated legacy data (T020)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('shows migrated milestones in the dashboard groups, assignment statuses, overview, directory and feeds, agreeing with the board', async () => {
    const admin = await createUser({ email: 'admin@example.com', name: 'Asha Admin' });
    const category = await createCategory(admin.id, 'Carpentry');
    const sharma = await createVendor(admin.id, { name: 'Sharma Interiors', phone: '9000000601', categoryId: category.id });
    const rao = await createVendor(admin.id, { name: 'Rao Tiles', phone: '9000000602', categoryId: category.id });
    const idle = await createVendor(admin.id, { name: 'Idle Glass', phone: '9000000603', categoryId: category.id });
    const project = await createProject(admin.id, 'Mehta Residence', 'ACTIVE');
    for (const vendor of [sharma, rao, idle]) await linkVendor(admin.id, vendor.id, project.id);

    // Legacy rows as Feature 002 left them: a late vendor activity in progress, a done one, a future one, a firm-team
    // activity (becomes a standalone task), and a delay and an issue on the late activity.
    const late = await createTimelineItem(admin.id, { projectId: project.id, name: 'Wardrobes', deadline: dayOffset(-4), responsibleVendorId: sharma.id });
    await insertProgressUpdate({ itemId: late.id, status: 'IN_PROGRESS', actorId: admin.id, createdAt: indiaNoon(dayOffset(-6)) });
    const done = await createTimelineItem(admin.id, { projectId: project.id, name: 'Floor tiling', deadline: dayOffset(-20), responsibleVendorId: rao.id });
    await insertProgressUpdate({ itemId: done.id, status: 'DONE', actorId: admin.id, createdAt: indiaNoon(dayOffset(-21)) });
    await createTimelineItem(admin.id, { projectId: project.id, name: 'Bathroom tiling', deadline: dayOffset(3), responsibleVendorId: rao.id });
    await createTimelineItem(admin.id, { projectId: project.id, name: 'Site measure', deadline: dayOffset(1), responsibleKind: 'FIRM_TEAM' });
    await prisma.delay.create({ data: { projectId: project.id, timelineItemId: late.id, reason: 'Laminate late', createdById: admin.id, updatedById: admin.id } });
    await prisma.coordinationIssue.create({ data: { projectId: project.id, timelineItemId: late.id, description: 'Ceiling clash', createdById: admin.id, updatedById: admin.id } });

    await prisma.$executeRawUnsafe(MIGRATION_SQL);
    const { client } = await signIn('admin@example.com');

    // Dashboard groups come from the migrated milestones and agree with the board (FR-019, SC-004).
    const dashboard = (await client.get('/api/dashboard')).body as { milestones: { id: string; name: string; group: string | null; status: string; progress: unknown; overdue_days: number | null }[]; attention_projects: { name: string; reasons: unknown[] }[] };
    const board = (await client.get(`/api/projects/${project.id}/board`)).body as { milestones: { id: string; status: string; progress: unknown; overdue_days: number | null }[]; progress: unknown; summary: { overdue_milestones: number } };
    expect(dashboard.milestones.map((row) => [row.name, row.group])).toEqual([['Wardrobes', 'OVERDUE'], ['Bathroom tiling', 'COMING_SOON']]);
    for (const row of dashboard.milestones) {
      const onBoard = board.milestones.find((milestone) => milestone.id === row.id)!;
      expect({ status: row.status, progress: row.progress, overdue_days: row.overdue_days }).toEqual({ status: onBoard.status, progress: onBoard.progress, overdue_days: onBoard.overdue_days });
    }
    expect(dashboard.attention_projects).toEqual([expect.objectContaining({ name: 'Mehta Residence', reasons: [{ type: 'OVERDUE_MILESTONES', count: 1 }] })]);

    // Assignment statuses from each vendor's migrated milestones (FR-011).
    const detail = (await client.get(`/api/projects/${project.id}`)).body as { links: { vendor_name: string; assignment_status: string }[]; progress: unknown; overdue_count: number; upcoming: { name: string }[] };
    expect(Object.fromEntries(detail.links.map((link) => [link.vendor_name, link.assignment_status]))).toEqual({ 'Sharma Interiors': 'DELAYED', 'Rao Tiles': 'IN_PROGRESS', 'Idle Glass': 'NO_MILESTONES' });

    // Overview and directory figures equal the board's (FR-016, FR-018, FR-031).
    expect({ progress: detail.progress, overdue_count: detail.overdue_count }).toEqual({ progress: board.progress, overdue_count: board.summary.overdue_milestones });
    expect(detail.upcoming.map((row) => row.name)).toEqual(['Wardrobes', 'Bathroom tiling']);
    const listed = ((await client.get('/api/projects')).body as { id: string; progress: unknown; next_deadline: string | null }[]).find((row) => row.id === project.id)!;
    expect({ progress: listed.progress, next_deadline: listed.next_deadline }).toEqual({ progress: board.progress, next_deadline: dayOffset(-4) });

    // The legacy delay and issue appear in the feed, shown on the milestone made from their item (FR-021).
    const feed = (await client.get('/api/dashboard/feeds/delays-issues')).body as { items: { text: string; milestone: { name: string } | null; earlier_record: { name: string } | null }[] };
    expect(feed.items.map((row) => [row.text, row.milestone?.name ?? null, row.earlier_record?.name ?? null]).sort()).toEqual([
      ['Ceiling clash', 'Wardrobes', 'Wardrobes'],
      ['Laminate late', 'Wardrobes', 'Wardrobes'],
    ]);
  });
});
