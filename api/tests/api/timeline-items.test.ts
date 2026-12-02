import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  app,
  createCategory,
  createProject,
  createTimelineItem,
  createUser,
  createVendor,
  dayOffset,
  insertProgressUpdate,
  linkVendor,
  resetDatabase,
  signIn,
} from '../helpers';
import { prisma } from '../../src/db';

// VM-002 T029 (contract; SET-13, DEC-33) supersedes the Feature 002 timeline-item write tests: the timeline is kept as
// read-only earlier records and every legacy write is refused, pointing to the board. Replaced here (named in the pull
// request): "saves milestones and activities", "refuses an unlinked vendor and an archived vendor as responsible",
// "names every field problem in one response", "archives and restores an item", "refuses every timeline write on an
// archived project", "never creates, changes, or removes a work schedule", "lets the Accountant change timeline data".
// Their read-side checks are kept below, with the records seeded as existing legacy data, as they will be after the
// migration. New milestone and task writes are tested in milestones.test.ts and tasks.test.ts.

async function setup() {
  const admin = await createUser({ email: 'admin@example.com' });
  const session = await signIn('admin@example.com');
  const category = await createCategory(admin.id, 'Carpentry');
  const vendor = await createVendor(admin.id, { name: 'Sharma Interiors', phone: '9000000101', categoryId: category.id });
  const project = await createProject(admin.id, 'Mehta Residence');
  await linkVendor(admin.id, vendor.id, project.id);
  return { admin, session, category, vendor, project };
}

const stamp = (actorId: string) => ({ createdById: actorId, updatedById: actorId });
const day = (value: string) => new Date(`${value}T00:00:00Z`);

describe('legacy timeline records, read-only (T029)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('lists legacy milestones and activities by deadline with their responsible party, unchanged (US1-1 to US1-3, kept)', async () => {
    const { admin, session, vendor, project } = await setup();
    const vendorBefore = await prisma.vendor.findUniqueOrThrow({ where: { id: vendor.id } });
    await createTimelineItem(admin.id, { projectId: project.id, name: 'Handover', deadline: dayOffset(20), itemType: 'MILESTONE' });
    await createTimelineItem(admin.id, { projectId: project.id, name: 'False ceiling, ground floor', plannedDate: dayOffset(5), deadline: dayOffset(10), responsibleVendorId: vendor.id });
    await createTimelineItem(admin.id, { projectId: project.id, name: 'Site measure', deadline: dayOffset(10), responsibleKind: 'FIRM_TEAM' });

    const timeline = await session.client.get(`/api/projects/${project.id}/timeline`);
    expect(timeline.status).toBe(200);
    expect(timeline.body.read_only).toBe(true);
    expect(timeline.body.items.map((item: { name: string; responsible: { label: string }; status: string }) => [item.name, item.responsible.label, item.status])).toEqual([
      ['False ceiling, ground floor', 'Sharma Interiors', 'NOT_STARTED'],
      ['Site measure', 'Firm team', 'NOT_STARTED'],
      ['Handover', 'No responsible party', 'NOT_STARTED'],
    ]);
    expect(timeline.body.archived_items).toEqual([]);
    expect(await prisma.vendor.findUniqueOrThrow({ where: { id: vendor.id } })).toEqual(vendorBefore);
  });

  it('keeps every earlier date and responsible party readable with author and time (US1-6, SC-005, kept)', async () => {
    const { admin, session, vendor, project } = await setup();
    const item = await createTimelineItem(admin.id, { projectId: project.id, name: 'Wiring', deadline: dayOffset(16), responsibleVendorId: vendor.id });
    for (const [from, to, at] of [[10, 12, 1], [12, 14, 2], [14, 16, 3]] as const) {
      await prisma.timelineDateChange.create({
        data: { timelineItemId: item.id, field: 'DEADLINE', oldValue: day(dayOffset(from)), newValue: day(dayOffset(to)), createdAt: new Date(Date.UTC(2026, 10, at)), ...stamp(admin.id) },
      });
    }
    await prisma.timelineResponsibleChange.create({
      data: { timelineItemId: item.id, oldKind: 'NONE', newKind: 'VENDOR', newVendorId: vendor.id, cause: 'EDIT', ...stamp(admin.id) },
    });

    const detail = await session.client.get(`/api/timeline-items/${item.id}`);
    expect(detail.status).toBe(200);
    expect(detail.body.read_only).toBe(true);
    const deadlines = detail.body.date_changes.filter((row: { field: string }) => row.field === 'DEADLINE');
    expect(deadlines.map((row: { old_value: string }) => row.old_value)).toEqual([dayOffset(14), dayOffset(12), dayOffset(10)]);
    for (const row of deadlines) {
      expect(row.created_by.name).toBe('admin@example.com');
      expect(row.created_at).toBeTruthy();
    }
    expect(detail.body.responsible_changes[0]).toMatchObject({ cause: 'EDIT', old: { kind: 'NONE' }, new: { kind: 'VENDOR', label: 'Sharma Interiors' } });
  });

  it('keeps archived records apart and readable, also on an archived project (US1-7, US1-8, kept)', async () => {
    const { admin, session, project } = await setup();
    await createTimelineItem(admin.id, { projectId: project.id, name: 'Painting', deadline: dayOffset(10) });
    await createTimelineItem(admin.id, { projectId: project.id, name: 'Polishing', deadline: dayOffset(10), archived: true });
    await prisma.project.update({ where: { id: project.id }, data: { archived: true } });
    const timeline = await session.client.get(`/api/projects/${project.id}/timeline`);
    expect(timeline.body.project.archived).toBe(true);
    expect(timeline.body.items.map((item: { name: string }) => item.name)).toEqual(['Painting']);
    expect(timeline.body.archived_items.map((item: { name: string }) => item.name)).toEqual(['Polishing']);
  });

  it('shows a responsible vendor archived later as archived (FR-005, kept)', async () => {
    const { admin, session, vendor, project } = await setup();
    const item = await createTimelineItem(admin.id, { projectId: project.id, name: 'Joinery', deadline: dayOffset(10), responsibleVendorId: vendor.id });
    await prisma.vendor.update({ where: { id: vendor.id }, data: { archived: true } });
    expect((await session.client.get(`/api/timeline-items/${item.id}`)).body.responsible).toMatchObject({ kind: 'VENDOR', vendor: { id: vendor.id, archived: true } });
  });

  it('names where each record now lives on the board, through its original-record link (SET-29, SET-30)', async () => {
    const { admin, session, project } = await setup();
    const activity = await createTimelineItem(admin.id, { projectId: project.id, name: 'Wiring', deadline: dayOffset(4) });
    const legacyMilestone = await createTimelineItem(admin.id, { projectId: project.id, name: 'Handover', deadline: dayOffset(9), itemType: 'MILESTONE' });
    const unconverted = await createTimelineItem(admin.id, { projectId: project.id, name: 'Shelved', deadline: dayOffset(9), archived: true });
    const milestone = await prisma.milestone.create({ data: { projectId: project.id, name: 'Electrical', ...stamp(admin.id) } });
    const task = await prisma.task.create({ data: { projectId: project.id, milestoneId: milestone.id, name: 'Wiring', legacyTimelineItemId: activity.id, ...stamp(admin.id) } });
    const handover = await prisma.milestone.create({ data: { projectId: project.id, name: 'Handover', legacyTimelineItemId: legacyMilestone.id, ...stamp(admin.id) } });
    await insertProgressUpdate({ itemId: activity.id, status: 'IN_PROGRESS', actorId: admin.id, note: 'Waiting for conduit' });

    const timeline = await session.client.get(`/api/projects/${project.id}/timeline`);
    const byName = Object.fromEntries([...timeline.body.items, ...timeline.body.archived_items].map((item: { name: string; converted_to: unknown }) => [item.name, item]));
    expect(byName.Wiring).toMatchObject({ status: 'IN_PROGRESS', latest_note: 'Waiting for conduit', converted_to: { kind: 'TASK', task: { id: task.id, name: 'Wiring' }, milestone: { id: milestone.id, name: 'Electrical' } } });
    expect(byName.Handover.converted_to).toEqual({ kind: 'MILESTONE', task: null, milestone: { id: handover.id, name: 'Handover' } });
    expect(byName.Shelved.converted_to).toBeNull();
    expect(unconverted.archived).toBe(true);
  });

  it('refuses every legacy write for every role, pointing to the board and changing nothing (contract; replaces the write tests)', async () => {
    const { admin, session, vendor, project } = await setup();
    const item = await createTimelineItem(admin.id, { projectId: project.id, name: 'Doors', deadline: dayOffset(4), responsibleVendorId: vendor.id });
    await createUser({ email: 'accountant@example.com', role: 'ACCOUNTANT', actorId: admin.id });
    await createUser({ email: 'office@example.com', role: 'OFFICE_TEAM', actorId: admin.id });
    const snapshot = async () => ({
      items: await prisma.timelineItem.findMany({ orderBy: { id: 'asc' } }),
      updates: await prisma.timelineProgressUpdate.count(),
      dates: await prisma.timelineDateChange.count(),
      responsible: await prisma.timelineResponsibleChange.count(),
      schedules: await prisma.workSchedule.count(),
      prices: await prisma.taskPriceEntry.count(),
      milestones: await prisma.milestone.count(),
      tasks: await prisma.task.count(),
    });
    const before = await snapshot();
    const writes: ['post' | 'patch', string, Record<string, unknown>][] = [
      ['post', `/api/projects/${project.id}/timeline-items`, { item_type: 'ACTIVITY', name: 'New', deadline: dayOffset(3) }],
      ['patch', `/api/timeline-items/${item.id}`, { name: 'Changed' }],
      ['post', `/api/timeline-items/${item.id}/archive`, {}],
      ['post', `/api/timeline-items/${item.id}/restore`, {}],
      ['post', `/api/timeline-items/${item.id}/progress-updates`, { status: 'DONE' }],
    ];
    for (const email of ['admin@example.com', 'accountant@example.com', 'office@example.com']) {
      const client = email === 'admin@example.com' ? session.client : (await signIn(email)).client;
      for (const [method, path, body] of writes) {
        const refused = await client[method](path).send(body);
        expect(refused.status).toBe(410);
        expect(refused.body.code).toBe('LEGACY_TIMELINE_READ_ONLY');
        expect(refused.body.message).toMatch(/Board/);
      }
    }
    expect(await snapshot()).toEqual(before);
  });

  it('refuses signed-out and revoked people on every legacy route (FR-024, SC-007, kept)', async () => {
    const { admin, session: adminSession, project } = await setup();
    const item = await createTimelineItem(admin.id, { projectId: project.id, name: 'Plumbing', deadline: dayOffset(5) });
    const office = await createUser({ email: 'office@example.com', role: 'OFFICE_TEAM', actorId: admin.id });
    const officeSession = await signIn('office@example.com');
    await adminSession.client.patch(`/api/staff/${office.id}`).send({ revoked: true });
    const routes: ['get' | 'post' | 'patch', string][] = [
      ['get', `/api/projects/${project.id}/timeline`],
      ['post', `/api/projects/${project.id}/timeline-items`],
      ['get', `/api/timeline-items/${item.id}`],
      ['patch', `/api/timeline-items/${item.id}`],
      ['post', `/api/timeline-items/${item.id}/archive`],
      ['post', `/api/timeline-items/${item.id}/restore`],
    ];
    for (const [method, path] of routes) {
      expect((await request(app)[method](path).send({})).status).toBe(401);
      expect((await officeSession.client[method](path).send({})).status).toBe(401);
    }
  });
});

// Feature 004: a vendor whose only assignment was removed is no longer linked (research.md §4). The timeline half of
// this test is superseded (legacy writes are refused); milestone responsibility refuses such a vendor in
// milestone-responsibility.test.ts. The coordination-issue half is kept.
describe('past assignments and coordination issues', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('refuses naming a vendor whose only assignment on the project was removed', async () => {
    const { admin, session, vendor, project } = await setup();
    await prisma.vendorProjectLink.updateMany({ where: { vendorId: vendor.id, projectId: project.id }, data: { removedAt: new Date(), removedById: admin.id } });
    const issue = await session.client.post(`/api/projects/${project.id}/coordination-issues`).send({ description: 'Tiler did not arrive', vendor_ids: [vendor.id] });
    expect(issue.status).toBe(409);
    expect(issue.body.code).toBe('VENDOR_NOT_LINKED');
  });
});

// Feature 004 US5: items due after the project's expected completion date are pointed out (FR-015b). Kept on the
// read-only legacy route, with the records seeded as legacy data.
describe('after project completion date marker', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('marks only open items whose deadline is after the expected completion date (US5-14, US5-15)', async () => {
    const { admin, session, project } = await setup();
    await prisma.project.update({ where: { id: project.id }, data: { expectedCompletionDate: day(dayOffset(10)) } });
    const make = (name: string, days: number) => createTimelineItem(admin.id, { projectId: project.id, name, deadline: dayOffset(days) });
    await make('On the date', 10);
    await make('One day after', 11);
    await make('Well before', 2);
    const finished = await make('Done after', 20);
    await insertProgressUpdate({ itemId: finished.id, status: 'DONE', actorId: admin.id });

    const marked = async () => {
      const timeline = await session.client.get(`/api/projects/${project.id}/timeline`);
      expect(timeline.status).toBe(200);
      return Object.fromEntries(timeline.body.items.map((item: { name: string; after_project_completion: boolean }) => [item.name, item.after_project_completion]));
    };
    expect(await marked()).toEqual({ 'On the date': false, 'One day after': true, 'Well before': false, 'Done after': false });
    await prisma.project.update({ where: { id: project.id }, data: { expectedCompletionDate: null } });
    expect(Object.values(await marked()).every((value) => value === false)).toBe(true);
  });

  it('refuses a signed-out caller (SC-008)', async () => {
    const { project } = await setup();
    expect((await request(app).get(`/api/projects/${project.id}/timeline`)).status).toBe(401);
  });
});
