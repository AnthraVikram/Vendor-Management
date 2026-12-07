import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app, createCategory, createProject, createUser, createVendor, dayOffset, linkVendor, resetDatabase, signIn } from '../helpers';
import { milestoneWith } from '../milestone-fixtures';
import { prisma } from '../../src/db';

// VM-004 US4 (FR-019, FR-020, FR-022, FR-032; SC-005). This file replaces the Feature 002 and Feature 004 item-based
// dashboard tests ("lists overdue items", "puts Due soon and Missing update items in their own lists", "shows the 10
// most recent delays and issues", "returns four empty lists", "lists every open item on active projects with its
// group", "keeps the Feature 002 lists unchanged") with the milestone rules that supersede them. Recent delays and
// issues are now paged by their own feed and tested in dashboard-feeds.test.ts.

type Row = {
  id: string;
  name: string;
  target_date: string | null;
  status: string;
  progress: { done: number; total: number; percent: number };
  overdue_days: number | null;
  group: string | null;
  project: { id: string; name: string };
  responsible: { kind: string; vendors: { id: string; name: string }[]; label: string };
  last_task_change_at: string | null;
};

async function setup() {
  const admin = await createUser({ email: 'admin@example.com', name: 'Asha Admin' });
  const session = await signIn('admin@example.com');
  const category = await createCategory(admin.id, 'Electrical');
  const vendor = await createVendor(admin.id, { name: 'Sri Electricals', phone: '9000000401', categoryId: category.id });
  const other = await createVendor(admin.id, { name: 'AquaFix Plumbing', phone: '9000000402', categoryId: category.id });
  return { admin, session, vendor, other };
}

describe('dashboard milestone groups (VM-004 US4, FR-019, FR-020)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('lists every open milestone on active projects with its target-date group at the IST date, leaving out completed and archived ones (US4-1, FR-019)', async () => {
    const { admin, session } = await setup();
    const lake = await createProject(admin.id, 'Lake House', 'ACTIVE');
    const held = await createProject(admin.id, 'Hill Villa', 'ON_HOLD');
    const shelved = await createProject(admin.id, 'Shelved Project', 'ACTIVE');
    for (const days of [-3, -1, 0, 1, 7, 8, 30, 31]) await milestoneWith(session.client, lake.id, { name: `D${days >= 0 ? '+' : ''}${days}`, target: dayOffset(days), tasks: ['NOT_STARTED'] });
    await milestoneWith(session.client, lake.id, { name: 'Undated', target: null });
    await milestoneWith(session.client, lake.id, { name: 'Done late', target: dayOffset(-9), tasks: ['DONE'] });
    await milestoneWith(session.client, lake.id, { name: 'Archived late', target: dayOffset(-9), tasks: ['NOT_STARTED'], archived: true });
    await milestoneWith(session.client, held.id, { name: 'On hold, overdue', target: dayOffset(-2), tasks: ['IN_PROGRESS', 'DONE'] });
    await milestoneWith(session.client, shelved.id, { name: 'On archived project', target: dayOffset(-2) });
    await session.client.post(`/api/projects/${shelved.id}/archive`);

    const response = await session.client.get('/api/dashboard');
    expect(response.status).toBe(200);
    const rows = response.body.milestones as Row[];
    const byName = Object.fromEntries(rows.map((row) => [row.name, row]));
    expect(Object.keys(byName).sort()).toEqual(['D+0', 'D+1', 'D+30', 'D+31', 'D+7', 'D+8', 'D-1', 'D-3', 'On hold, overdue', 'Undated'].sort());
    expect(rows.map((row) => [row.name, row.group, row.overdue_days])).toEqual([
      ['D-3', 'OVERDUE', 3],
      ['On hold, overdue', 'OVERDUE', 2],
      ['D-1', 'OVERDUE', 1],
      ['D+0', 'DUE_TODAY', null],
      ['D+1', 'COMING_SOON', null],
      ['D+7', 'COMING_SOON', null],
      ['D+8', 'UPCOMING', null],
      ['D+30', 'UPCOMING', null],
      // Beyond 30 days and undated milestones are only in All (null group); undated come last and are never overdue.
      ['D+31', null, null],
      ['Undated', null, null],
    ]);
    expect(byName['On hold, overdue']).toMatchObject({ project: { id: held.id, name: 'Hill Villa' }, status: 'IN_PROGRESS', progress: { done: 1, total: 2, percent: 50 }, target_date: dayOffset(-2) });
    expect(byName['Undated']).toMatchObject({ status: 'NOT_STARTED', progress: { done: 0, total: 0, percent: 0 } });
  });

  it('names the responsible party as each vendor, "Firm team" or "None", and carries every vendor for the filters (FR-019, FR-020, US4-4)', async () => {
    const { admin, session, vendor, other } = await setup();
    const lake = await createProject(admin.id, 'Lake House', 'ACTIVE');
    await linkVendor(admin.id, vendor.id, lake.id);
    await linkVendor(admin.id, other.id, lake.id);
    await milestoneWith(session.client, lake.id, { name: 'Shared', target: dayOffset(2), vendors: [vendor.id, other.id] });
    await milestoneWith(session.client, lake.id, { name: 'Firm', target: dayOffset(3), kind: 'FIRM_TEAM' });
    await milestoneWith(session.client, lake.id, { name: 'Nobody', target: dayOffset(4) });

    const rows = (await session.client.get('/api/dashboard')).body.milestones as Row[];
    const byName = Object.fromEntries(rows.map((row) => [row.name, row]));
    expect(byName['Shared'].responsible).toMatchObject({ kind: 'VENDORS', label: 'AquaFix Plumbing, Sri Electricals' });
    expect(byName['Shared'].responsible.vendors.map((v) => v.id).sort()).toEqual([vendor.id, other.id].sort());
    expect(byName['Firm'].responsible).toMatchObject({ kind: 'FIRM_TEAM', vendors: [], label: 'Firm team' });
    expect(byName['Nobody'].responsible).toMatchObject({ kind: 'NONE', vendors: [], label: 'None' });
  });

  it('gives each milestone its most recent task status change for the sort, or none (FR-020)', async () => {
    const { admin, session } = await setup();
    const lake = await createProject(admin.id, 'Lake House', 'ACTIVE');
    await milestoneWith(session.client, lake.id, { name: 'Moved', target: dayOffset(5), tasks: ['IN_PROGRESS', 'NOT_STARTED'] });
    await milestoneWith(session.client, lake.id, { name: 'Untouched', target: dayOffset(6), tasks: ['NOT_STARTED'] });
    const rows = (await session.client.get('/api/dashboard')).body.milestones as Row[];
    const moved = rows.find((row) => row.name === 'Moved')!;
    const latest = await prisma.taskStatusChange.findFirstOrThrow({ where: { task: { milestone: { name: 'Moved' } } }, orderBy: { createdAt: 'desc' } });
    expect(moved.last_task_change_at).toBe(latest.createdAt.toISOString());
    expect(rows.find((row) => row.name === 'Untouched')!.last_task_change_at).toBeNull();
  });

  it('matches the board for every milestone it shows (SC-004)', async () => {
    const { admin, session } = await setup();
    const lake = await createProject(admin.id, 'Lake House', 'ACTIVE');
    await milestoneWith(session.client, lake.id, { name: 'Late', target: dayOffset(-4), tasks: ['DONE', 'IN_PROGRESS', 'NOT_STARTED'] });
    await milestoneWith(session.client, lake.id, { name: 'Next', target: dayOffset(4), tasks: ['NOT_STARTED'] });
    const rows = (await session.client.get('/api/dashboard')).body.milestones as Row[];
    const board = (await session.client.get(`/api/projects/${lake.id}/board`)).body.milestones as Row[];
    for (const row of rows) {
      const onBoard = board.find((milestone) => milestone.id === row.id)!;
      expect({ status: row.status, progress: row.progress, overdue_days: row.overdue_days, target_date: row.target_date }).toEqual({
        status: onBoard.status, progress: onBoard.progress, overdue_days: onBoard.overdue_days, target_date: onBoard.target_date,
      });
    }
  });

  it('shows no task-level date, overdue flag or Missing update anywhere (FR-032, US4-9)', async () => {
    const { admin, session } = await setup();
    const lake = await createProject(admin.id, 'Lake House', 'ACTIVE');
    await milestoneWith(session.client, lake.id, { name: 'Late', target: dayOffset(-4), tasks: ['IN_PROGRESS'] });
    const body = (await session.client.get('/api/dashboard')).body;
    expect(Object.keys(body).sort()).toEqual(['attention_projects', 'milestones', 'today']);
    expect(Object.keys(body.milestones[0]).sort()).toEqual(['group', 'id', 'last_task_change_at', 'name', 'overdue_days', 'progress', 'project', 'responsible', 'status', 'target_date']);
    expect(JSON.stringify(body)).not.toMatch(/missing|deadline|due_date/i);
  });
});

describe('projects needing attention (VM-004 US4-5, FR-022)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('lists Delayed projects and Ongoing projects with overdue milestones once each, Delayed first, then by overdue milestones', async () => {
    const { session } = await setup();
    const make = async (name: string, status: string, date: string | null) => (await session.client.post('/api/projects').send({ name, status, expected_completion_date: date })).body as { id: string };
    const delayedLate = await make('Delayed And Late', 'ACTIVE', dayOffset(-1));
    await milestoneWith(session.client, delayedLate.id, { target: dayOffset(-2), tasks: ['NOT_STARTED'] });
    const delayedOnly = await make('Delayed Only', 'ACTIVE', dayOffset(-5));
    const twoLate = await make('Two Late', 'ACTIVE', dayOffset(30));
    await milestoneWith(session.client, twoLate.id, { target: dayOffset(-1), tasks: ['NOT_STARTED'] });
    await milestoneWith(session.client, twoLate.id, { target: dayOffset(-3), tasks: ['IN_PROGRESS'] });
    const oneLate = await make('One Late', 'ON_HOLD', null);
    await milestoneWith(session.client, oneLate.id, { target: dayOffset(-1), tasks: ['NOT_STARTED'] });
    const fine = await make('Fine', 'ACTIVE', dayOffset(10));
    await milestoneWith(session.client, fine.id, { target: dayOffset(2), tasks: ['NOT_STARTED'] });
    const completed = await make('Completed With Late', 'COMPLETED', dayOffset(-10));
    await milestoneWith(session.client, completed.id, { target: dayOffset(-4), tasks: ['NOT_STARTED'] });
    const archived = await make('Archived Late', 'ACTIVE', dayOffset(-10));
    await session.client.post(`/api/projects/${archived.id}/archive`);

    const attention = (await session.client.get('/api/dashboard')).body.attention_projects as { id: string; name: string; health: string; progress: unknown; overdue_count: number; reasons: unknown[] }[];
    expect(attention.map((row) => row.name)).toEqual(['Delayed And Late', 'Delayed Only', 'Two Late', 'One Late']);
    expect(attention[0]).toMatchObject({ health: 'DELAYED', overdue_count: 1, reasons: [{ type: 'PAST_EXPECTED_COMPLETION' }, { type: 'OVERDUE_MILESTONES', count: 1 }] });
    expect(attention[1].reasons).toEqual([{ type: 'PAST_EXPECTED_COMPLETION' }]);
    expect(attention[2]).toMatchObject({ health: 'ONGOING', overdue_count: 2, reasons: [{ type: 'OVERDUE_MILESTONES', count: 2 }], progress: { done: 0, total: 2, percent: 0 } });
    expect(delayedOnly.id).toBeDefined();
  });
});

describe('dashboard access (FR-015, FR-021)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('is the same for every role and refuses a signed-out caller', async () => {
    const { admin, session } = await setup();
    const lake = await createProject(admin.id, 'Lake House', 'ACTIVE');
    await milestoneWith(session.client, lake.id, { target: dayOffset(-1), tasks: ['NOT_STARTED'] });
    await createUser({ email: 'office@example.com', role: 'OFFICE_TEAM', actorId: admin.id });
    await createUser({ email: 'accounts@example.com', role: 'ACCOUNTANT', actorId: admin.id });
    const asAdmin = (await session.client.get('/api/dashboard')).body;
    for (const email of ['office@example.com', 'accounts@example.com']) {
      expect((await (await signIn(email)).client.get('/api/dashboard')).body).toEqual(asAdmin);
    }
    expect((await request(app).get('/api/dashboard')).status).toBe(401);
  });
});
