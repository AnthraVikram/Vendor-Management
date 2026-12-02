import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import {
  createCategory,
  createProject,
  createTimelineItem,
  createUser,
  createVendor,
  dayOffset,
  indiaNoon,
  insertProgressUpdate,
  linkVendor,
  resetDatabase,
} from '../helpers';

// VM-002 T027: one test per SET-13 item and DEC-23 point (spec section 16.1). Runs on the guarded test database only:
// legacy rows are written as Feature 002 left them, then the T028 migration's own SQL runs against them.
const MIGRATION_SQL = fs.readFileSync(
  path.join(__dirname, '..', '..', 'prisma', 'migrations', '20261203120100_legacy_timeline_to_milestones', 'migration.sql'),
  'utf8',
);

async function migrate() {
  await prisma.$executeRawUnsafe(MIGRATION_SQL);
}

async function setup() {
  const admin = await createUser({ email: 'admin@example.com', name: 'Asha Admin' });
  const office = await createUser({ email: 'office@example.com', name: 'Omar Office', role: 'OFFICE_TEAM', actorId: admin.id });
  const category = await createCategory(admin.id, 'Carpentry');
  const vendor = await createVendor(admin.id, { name: 'Sharma Interiors', phone: '9000000501', categoryId: category.id });
  const other = await createVendor(admin.id, { name: 'Rao Tiles', phone: '9000000502', categoryId: category.id });
  const project = await createProject(admin.id, 'Mehta Residence');
  await linkVendor(admin.id, vendor.id, project.id);
  await linkVendor(admin.id, other.id, project.id);
  return { admin, office, category, vendor, other, project };
}

const stamp = (id: string) => ({ createdById: id, updatedById: id });
const day = (value: string) => new Date(`${value}T00:00:00Z`);

async function schedule(input: { actorId: string; vendorId: string; projectId: string; task: string }) {
  return prisma.workSchedule.create({
    data: { vendorId: input.vendorId, projectId: input.projectId, task: input.task, workDate: day('2026-11-02'), startTime: '09:00', endTime: '12:00', requiredTeamSize: 2, ...stamp(input.actorId) },
  });
}

describe('legacy timeline migration (SET-13, DEC-23; T027, T028)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('item 1, DEC-23.2: a vendor-assigned activity becomes a milestone named after it, with the vendor, and its own task', async () => {
    const { office, vendor, project } = await setup();
    const item = await createTimelineItem(office.id, { projectId: project.id, name: 'False ceiling', deadline: '2026-12-20', plannedDate: '2026-12-01', responsibleVendorId: vendor.id });
    await prisma.timelineItem.update({ where: { id: item.id }, data: { description: 'Ground floor' } });
    await migrate();

    const milestone = await prisma.milestone.findUniqueOrThrow({ where: { legacyTimelineItemId: item.id }, include: { vendors: true, tasks: true } });
    expect(milestone).toMatchObject({ projectId: project.id, name: 'False ceiling', description: 'Ground floor', responsibleKind: 'VENDORS', archived: false, createdById: office.id });
    expect(milestone.vendors.map((row) => [row.vendorId, row.removedAt])).toEqual([[vendor.id, null]]);
    expect(milestone.tasks).toHaveLength(1);
    expect(milestone.tasks[0]).toMatchObject({ name: 'False ceiling', description: 'Ground floor', legacyTimelineItemId: item.id, projectId: project.id });
  });

  it('item 2: an activity without vendor responsibility becomes a standalone task, with no artificial milestone', async () => {
    const { admin, project } = await setup();
    const firm = await createTimelineItem(admin.id, { projectId: project.id, name: 'Site measure', deadline: '2026-12-05', responsibleKind: 'FIRM_TEAM' });
    const none = await createTimelineItem(admin.id, { projectId: project.id, name: 'Snag walk', deadline: '2026-12-06' });
    await migrate();
    for (const item of [firm, none]) {
      expect(await prisma.task.findUniqueOrThrow({ where: { legacyTimelineItemId: item.id } })).toMatchObject({ milestoneId: null, name: item.name });
    }
    expect(await prisma.milestone.count()).toBe(0);
  });

  it('item 3: the activity deadline becomes the new milestone target date; without a vendor it stays only in the legacy record', async () => {
    const { admin, vendor, project } = await setup();
    const assigned = await createTimelineItem(admin.id, { projectId: project.id, name: 'Joinery', deadline: '2026-12-20', responsibleVendorId: vendor.id });
    const unassigned = await createTimelineItem(admin.id, { projectId: project.id, name: 'Measure', deadline: '2026-12-08' });
    await migrate();
    expect((await prisma.milestone.findUniqueOrThrow({ where: { legacyTimelineItemId: assigned.id } })).targetDate).toEqual(day('2026-12-20'));
    const task = await prisma.task.findUniqueOrThrow({ where: { legacyTimelineItemId: unassigned.id } });
    expect(Object.keys(task).filter((key) => /deadline|target|planned|due/i.test(key))).toEqual([]);
    expect((await prisma.timelineItem.findUniqueOrThrow({ where: { id: unassigned.id } })).deadline).toEqual(day('2026-12-08'));
  });

  it('item 4: the latest legacy update gives the task status; no update is Not Started; each task starts with one MIGRATED entry', async () => {
    const { admin, project } = await setup();
    const make = (name: string) => createTimelineItem(admin.id, { projectId: project.id, name, deadline: dayOffset(5) });
    const untouched = await make('Untouched');
    const started = await make('Started');
    const finished = await make('Finished');
    const reopened = await make('Reopened');
    await insertProgressUpdate({ itemId: started.id, status: 'IN_PROGRESS', actorId: admin.id });
    await insertProgressUpdate({ itemId: finished.id, status: 'IN_PROGRESS', actorId: admin.id, createdAt: indiaNoon(dayOffset(-3)) });
    await insertProgressUpdate({ itemId: finished.id, status: 'DONE', actorId: admin.id, createdAt: indiaNoon(dayOffset(-2)) });
    await insertProgressUpdate({ itemId: reopened.id, status: 'DONE', actorId: admin.id, createdAt: indiaNoon(dayOffset(-3)) });
    await insertProgressUpdate({ itemId: reopened.id, status: 'NOT_STARTED', actorId: admin.id, createdAt: indiaNoon(dayOffset(-1)) });
    await migrate();

    const statusOf = async (id: string) => (await prisma.task.findUniqueOrThrow({ where: { legacyTimelineItemId: id }, include: { statusChanges: true } }));
    for (const [item, status] of [[untouched, 'NOT_STARTED'], [started, 'IN_PROGRESS'], [finished, 'DONE'], [reopened, 'NOT_STARTED']] as const) {
      const task = await statusOf(item.id);
      expect(task.status).toBe(status);
      expect(task.statusChanges.map((row) => [row.source, row.oldStatus, row.newStatus])).toEqual([['MIGRATED', null, status]]);
    }
  });

  it('item 5, DEC-23.1: a legacy milestone keeps its deadline as target date, its planned date and Done status stay in the legacy record, and it shows Not Started, 0%', async () => {
    const { admin, vendor, project } = await setup();
    const handover = await createTimelineItem(admin.id, { projectId: project.id, name: 'Handover', deadline: '2027-01-30', plannedDate: '2027-01-20', itemType: 'MILESTONE', responsibleKind: 'FIRM_TEAM' });
    const civil = await createTimelineItem(admin.id, { projectId: project.id, name: 'Civil done', deadline: '2026-11-30', itemType: 'MILESTONE', responsibleVendorId: vendor.id });
    await insertProgressUpdate({ itemId: handover.id, status: 'DONE', actorId: admin.id });
    const before = await prisma.timelineItem.findUniqueOrThrow({ where: { id: handover.id } });
    await migrate();

    const migrated = await prisma.milestone.findUniqueOrThrow({ where: { legacyTimelineItemId: handover.id }, include: { tasks: true } });
    expect(migrated).toMatchObject({ name: 'Handover', targetDate: day('2027-01-30'), responsibleKind: 'FIRM_TEAM', tasks: [] });
    expect(await prisma.task.count({ where: { legacyTimelineItemId: handover.id } })).toBe(0);
    expect(await prisma.timelineItem.findUniqueOrThrow({ where: { id: handover.id } })).toEqual(before);
    expect((await prisma.timelineProgressUpdate.findFirstOrThrow({ where: { timelineItemId: handover.id } })).status).toBe('DONE');
    expect((await prisma.milestone.findUniqueOrThrow({ where: { legacyTimelineItemId: civil.id }, include: { vendors: true } })).vendors.map((row) => row.vendorId)).toEqual([vendor.id]);
  });

  it('item 6, DEC-23.3: a schedule is linked only to the single same-project, same-vendor activity; otherwise it is kept and flagged', async () => {
    const { admin, vendor, other, project } = await setup();
    const third = await createVendor(admin.id, { name: 'Iyer Painters', phone: '9000000503', categoryId: (await createCategory(admin.id, 'Painting')).id });
    await linkVendor(admin.id, third.id, project.id);
    const single = await createTimelineItem(admin.id, { projectId: project.id, name: 'Joinery', deadline: dayOffset(9), responsibleVendorId: vendor.id });
    await createTimelineItem(admin.id, { projectId: project.id, name: 'Tiling, bathrooms', deadline: dayOffset(9), responsibleVendorId: other.id });
    await createTimelineItem(admin.id, { projectId: project.id, name: 'Tiling, kitchen', deadline: dayOffset(9), responsibleVendorId: other.id });
    const matched = await schedule({ actorId: admin.id, vendorId: vendor.id, projectId: project.id, task: 'Wardrobes' });
    const ambiguous = await schedule({ actorId: admin.id, vendorId: other.id, projectId: project.id, task: 'Tiles' });
    const unmatched = await schedule({ actorId: admin.id, vendorId: third.id, projectId: project.id, task: 'Primer' });
    await prisma.taskPriceEntry.create({ data: { scheduleId: matched.id, amount: '1000.00', kind: 'CHARGE', ...stamp(admin.id) } });
    await migrate();

    const milestone = await prisma.milestone.findUniqueOrThrow({ where: { legacyTimelineItemId: single.id } });
    const after = await prisma.workSchedule.findUniqueOrThrow({ where: { id: matched.id }, include: { prices: true } });
    expect(after).toMatchObject({ milestoneId: milestone.id, task: 'Wardrobes', vendorId: vendor.id, startTime: '09:00', endTime: '12:00', requiredTeamSize: 2, updatedAt: matched.updatedAt });
    expect(after.prices.map((row) => row.amount.toString())).toEqual(['1000']);
    for (const kept of [ambiguous, unmatched]) {
      expect(await prisma.workSchedule.findUniqueOrThrow({ where: { id: kept.id } })).toEqual({ ...kept, milestoneId: null });
    }
    const flags = await prisma.legacyReconciliationFlag.findMany({ where: { entity: 'WORK_SCHEDULE' } });
    expect(flags.map((flag) => flag.entityId).sort()).toEqual([ambiguous.id, unmatched.id].sort());
    expect(flags.find((flag) => flag.entityId === ambiguous.id)!.reason).toMatch(/more than one/i);
    expect(flags.find((flag) => flag.entityId === unmatched.id)!.reason).toMatch(/no activity/i);
  });

  it('item 6, DEC-23.3: an archived activity for the same vendor makes the match ambiguous, so it is not guessed', async () => {
    const { admin, vendor, project } = await setup();
    await createTimelineItem(admin.id, { projectId: project.id, name: 'Joinery', deadline: dayOffset(9), responsibleVendorId: vendor.id });
    await createTimelineItem(admin.id, { projectId: project.id, name: 'Old joinery', deadline: dayOffset(9), responsibleVendorId: vendor.id, archived: true });
    const booked = await schedule({ actorId: admin.id, vendorId: vendor.id, projectId: project.id, task: 'Doors' });
    await migrate();
    expect((await prisma.workSchedule.findUniqueOrThrow({ where: { id: booked.id } })).milestoneId).toBeNull();
    expect(await prisma.legacyReconciliationFlag.count({ where: { entity: 'WORK_SCHEDULE', entityId: booked.id } })).toBe(1);
  });

  it('item 7: a responsible vendor that cannot be matched confidently (no current project link) is not assigned, kept in the legacy record and flagged', async () => {
    const { admin, vendor, project } = await setup();
    const item = await createTimelineItem(admin.id, { projectId: project.id, name: 'Joinery', deadline: dayOffset(9), responsibleVendorId: vendor.id });
    await prisma.vendorProjectLink.updateMany({ where: { vendorId: vendor.id, projectId: project.id }, data: { removedAt: new Date(), removedById: admin.id } });
    await migrate();
    const milestone = await prisma.milestone.findUniqueOrThrow({ where: { legacyTimelineItemId: item.id }, include: { vendors: true, tasks: true } });
    expect(milestone).toMatchObject({ responsibleKind: 'NONE', vendors: [] });
    expect(milestone.tasks).toHaveLength(1);
    expect((await prisma.timelineItem.findUniqueOrThrow({ where: { id: item.id } })).responsibleVendorId).toBe(vendor.id);
    expect(await prisma.legacyReconciliationFlag.findMany({ where: { entity: 'RESPONSIBILITY' } })).toEqual([expect.objectContaining({ entityId: item.id })]);
  });

  it('item 8: every legacy record and its history stay exactly as they were, with no fabricated task update', async () => {
    const { admin, office, vendor, project } = await setup();
    const item = await createTimelineItem(admin.id, { projectId: project.id, name: 'Joinery', deadline: dayOffset(9), responsibleVendorId: vendor.id });
    await insertProgressUpdate({ itemId: item.id, status: 'IN_PROGRESS', note: 'Frames up', actorId: office.id });
    await prisma.timelineDateChange.create({ data: { timelineItemId: item.id, field: 'DEADLINE', oldValue: day(dayOffset(5)), newValue: day(dayOffset(9)), ...stamp(admin.id) } });
    await prisma.timelineResponsibleChange.create({ data: { timelineItemId: item.id, oldKind: 'NONE', newKind: 'VENDOR', newVendorId: vendor.id, cause: 'EDIT', ...stamp(admin.id) } });
    await prisma.delay.create({ data: { projectId: project.id, timelineItemId: item.id, reason: 'Board late', ...stamp(office.id) } });
    await prisma.coordinationIssue.create({ data: { projectId: project.id, timelineItemId: item.id, description: 'Ceiling clash', ...stamp(admin.id) } });
    await prisma.historyEntry.create({ data: { projectId: project.id, action: 'EDITED', details: { note: 'before migration' }, ...stamp(admin.id) } });
    const snapshot = async () => ({
      items: await prisma.timelineItem.findMany({ orderBy: { id: 'asc' } }),
      updates: await prisma.timelineProgressUpdate.findMany({ orderBy: { seq: 'asc' } }),
      dates: await prisma.timelineDateChange.findMany({ orderBy: { id: 'asc' } }),
      responsible: await prisma.timelineResponsibleChange.findMany({ orderBy: { id: 'asc' } }),
      delays: await prisma.delay.findMany({ orderBy: { id: 'asc' } }),
      issues: await prisma.coordinationIssue.findMany({ orderBy: { id: 'asc' } }),
      history: await prisma.historyEntry.findMany({ orderBy: { id: 'asc' } }),
      links: await prisma.vendorProjectLink.findMany({ orderBy: { id: 'asc' } }),
    });
    const before = await snapshot();
    await migrate();
    expect(await snapshot()).toEqual(before);
    const task = await prisma.task.findUniqueOrThrow({ where: { legacyTimelineItemId: item.id }, include: { statusChanges: true } });
    expect(task.statusChanges).toHaveLength(1);
    expect(task.statusChanges[0]).toMatchObject({ source: 'MIGRATED', oldStatus: null, newStatus: 'IN_PROGRESS' });
    expect(await prisma.milestoneStatusChange.count()).toBe(0);
  });

  it('DEC-23.4: archived activities and milestones are not converted and stay archived legacy records', async () => {
    const { admin, vendor, project } = await setup();
    const activity = await createTimelineItem(admin.id, { projectId: project.id, name: 'Shelved', deadline: dayOffset(4), responsibleVendorId: vendor.id, archived: true });
    const milestone = await createTimelineItem(admin.id, { projectId: project.id, name: 'Old checkpoint', deadline: dayOffset(4), itemType: 'MILESTONE', archived: true });
    await migrate();
    expect(await prisma.milestone.count()).toBe(0);
    expect(await prisma.task.count()).toBe(0);
    for (const item of [activity, milestone]) expect((await prisma.timelineItem.findUniqueOrThrow({ where: { id: item.id } })).archived).toBe(true);
  });

  it('is safe to run again: a second run creates, links and flags nothing new', async () => {
    const { admin, vendor, other, project } = await setup();
    await createTimelineItem(admin.id, { projectId: project.id, name: 'Joinery', deadline: dayOffset(9), responsibleVendorId: vendor.id });
    await createTimelineItem(admin.id, { projectId: project.id, name: 'Measure', deadline: dayOffset(3) });
    await schedule({ actorId: admin.id, vendorId: vendor.id, projectId: project.id, task: 'Doors' });
    await schedule({ actorId: admin.id, vendorId: other.id, projectId: project.id, task: 'Tiles' });
    await migrate();
    const counts = async () => [
      await prisma.milestone.count(),
      await prisma.milestoneVendor.count(),
      await prisma.task.count(),
      await prisma.taskStatusChange.count(),
      await prisma.legacyReconciliationFlag.count(),
      await prisma.workSchedule.count({ where: { milestoneId: { not: null } } }),
    ];
    const first = await counts();
    expect(first).toEqual([1, 1, 2, 2, 1, 1]);
    await migrate();
    expect(await counts()).toEqual(first);
  });

  it('shows migrated work on the board with derived status and progress', async () => {
    const { admin, vendor, project } = await setup();
    const item = await createTimelineItem(admin.id, { projectId: project.id, name: 'Joinery', deadline: '2026-12-20', responsibleVendorId: vendor.id });
    await insertProgressUpdate({ itemId: item.id, status: 'DONE', actorId: admin.id });
    await migrate();
    const { buildBoard } = await import('../../src/modules/milestones/board');
    const board = await buildBoard(project.id);
    expect(board.milestones[0]).toMatchObject({ name: 'Joinery', target_date: '2026-12-20', status: 'COMPLETED', progress: { done: 1, total: 1, percent: 100 }, vendors: [{ id: vendor.id }] });
    expect(board.progress).toEqual({ done: 1, total: 1, percent: 100 });
  });
});
