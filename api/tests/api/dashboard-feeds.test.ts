import { beforeEach, describe, expect, it } from 'vitest';
import type { HistoryAction } from '@prisma/client';
import { prisma } from '../../src/db';
import { createAdvance, createCategory, createProject, createUser, createVendor, dayOffset, resetDatabase, signIn } from '../helpers';
import { milestoneWith } from '../milestone-fixtures';

// VM-004 US4 (FR-021, FR-026, FR-034, SC-006; SET-32, SET-33): the three bottom-panel feeds, paged newest first by an
// opaque cursor. Keeps the Feature 005 "recently updated projects" and "recent activity" cases (moved from
// dashboard-overview.test.ts) and the Feature 002 "shows the 10 most recent delays and issues" case (from
// dashboard.test.ts), and adds paging to the end with no repeat or gap.

type Agent = Awaited<ReturnType<typeof signIn>>['client'];
let admin: { id: string };
let client: Agent;

beforeEach(async () => {
  await resetDatabase();
  admin = await createUser({ email: 'admin@example.com', name: 'Asha Admin' });
  client = (await signIn('admin@example.com')).client;
});

const at = (minutesAgo: number) => new Date(Date.now() - minutesAgo * 60_000);

async function allPages<T>(agent: Agent, feed: string, between?: (pageIndex: number) => Promise<void>) {
  const pages: T[][] = [];
  let cursor: string | null = null;
  do {
    const response = await agent.get(`/api/dashboard/feeds/${feed}`).query(cursor ? { cursor } : {});
    expect(response.status).toBe(200);
    pages.push(response.body.items as T[]);
    cursor = response.body.next_cursor;
    if (between) await between(pages.length);
    // A cursor bug must fail the test, not hang it.
    expect(pages.length).toBeLessThan(20);
  } while (cursor);
  return pages;
}

describe('recent delays and coordination issues feed (FR-021, FR-034)', () => {
  it('pages every delay and issue on active projects newest first, 10 at a time, with no repeat or gap', async () => {
    const lake = await createProject(admin.id, 'Lake House', 'ACTIVE');
    const ms = await milestoneWith(client, lake.id, { name: 'Electrical, plumbing', target: dayOffset(-2) });
    const ids: string[] = [];
    for (let index = 0; index < 13; index += 1) {
      const delay = await prisma.delay.create({ data: { projectId: lake.id, milestoneId: index % 2 ? ms.id : null, reason: `Delay ${index}`, createdAt: at(100 - index * 3), createdById: admin.id, updatedById: admin.id } });
      const issue = await prisma.coordinationIssue.create({ data: { projectId: lake.id, description: `Issue ${index}`, createdAt: at(100 - index * 3 - 1), createdById: admin.id, updatedById: admin.id } });
      ids.push(delay.id, issue.id);
    }
    // A delay and an issue at the same instant: the delay comes first, whatever page boundary falls between them.
    const same = at(5);
    const tieDelay = await prisma.delay.create({ data: { projectId: lake.id, reason: 'Same instant delay', createdAt: same, createdById: admin.id, updatedById: admin.id } });
    const tieIssue = await prisma.coordinationIssue.create({ data: { projectId: lake.id, description: 'Same instant issue', createdAt: same, createdById: admin.id, updatedById: admin.id } });
    const shelved = await createProject(admin.id, 'Shelved', 'ACTIVE');
    await prisma.delay.create({ data: { projectId: shelved.id, reason: 'On archived project', createdById: admin.id, updatedById: admin.id } });
    await prisma.project.update({ where: { id: shelved.id }, data: { archived: true } });

    let added: string | null = null;
    const pages = await allPages<{ id: string; kind: string; text: string; project: { name: string }; level: string; milestone: { name: string } | null; created_at: string }>(client, 'delays-issues', async (pageIndex) => {
      // A record added after the first page is not slipped into later pages.
      if (pageIndex === 1) added = (await prisma.delay.create({ data: { projectId: lake.id, reason: 'Added later', createdById: admin.id, updatedById: admin.id } })).id;
    });
    expect(pages.map((page) => page.length)).toEqual([10, 10, 8]);
    const rows = pages.flat();
    expect(new Set(rows.map((row) => row.id)).size).toBe(rows.length);
    expect(rows.map((row) => row.id).sort()).toEqual([...ids, tieDelay.id, tieIssue.id].sort());
    const times = rows.map((row) => new Date(row.created_at).getTime());
    expect(times).toEqual([...times].sort((a, b) => b - a));
    expect(rows[0]).toMatchObject({ id: tieDelay.id, kind: 'DELAY', text: 'Same instant delay', project: { name: 'Lake House' }, level: 'PROJECT' });
    expect(rows[1]).toMatchObject({ id: tieIssue.id, kind: 'COORDINATION_ISSUE' });
    expect(rows.find((row) => row.text === 'Delay 1')).toMatchObject({ level: 'MILESTONE', milestone: { name: 'Electrical, plumbing' } });
    expect(rows.map((row) => row.id)).not.toContain(added);
    // Loading again starts from the newest, which now includes the added record.
    expect((await client.get('/api/dashboard/feeds/delays-issues')).body.items[0].id).toBe(added);
  });

  it('refuses a cursor that is not valid or belongs to another feed', async () => {
    expect((await client.get('/api/dashboard/feeds/delays-issues').query({ cursor: 'not-a-cursor' })).status).toBe(400);
    const project = await createProject(admin.id, 'Lake House', 'ACTIVE');
    for (let minutes = 30; minutes >= 18; minutes -= 1) await prisma.historyEntry.create({ data: { projectId: project.id, action: 'EDITED', createdAt: at(minutes), createdById: admin.id, updatedById: admin.id } });
    const activityCursor = (await client.get('/api/dashboard/feeds/activity')).body.next_cursor as string;
    expect(activityCursor).toEqual(expect.any(String));
    const refused = await client.get('/api/dashboard/feeds/delays-issues').query({ cursor: activityCursor });
    expect(refused.status).toBe(400);
    expect(refused.body.code).toBe('BAD_CURSOR');
  });

  it('says there is nothing when there are no records', async () => {
    expect((await client.get('/api/dashboard/feeds/delays-issues')).body).toEqual({ items: [], next_cursor: null });
  });
});

describe('recent activity feed (FR-026, FR-034, VM-006-FR-037)', () => {
  async function history(target: { vendorId?: string; projectId?: string; clientAdvanceId?: string }, action: HistoryAction, minutesAgo: number) {
    return prisma.historyEntry.create({ data: { ...target, action, createdAt: at(minutesAgo), createdById: admin.id, updatedById: admin.id } });
  }

  it('pages every vendor and project history entry newest first with who, what and when', async () => {
    const category = await createCategory(admin.id, 'Carpentry');
    const vendor = await createVendor(admin.id, { name: 'Mehta Carpentry', phone: '9000000821', categoryId: category.id });
    const project = await createProject(admin.id, 'Lake House', 'ACTIVE');
    await prisma.historyEntry.deleteMany();
    for (let minutes = 40; minutes >= 9; minutes -= 1) await history({ projectId: project.id }, 'EDITED', minutes);
    await history({ vendorId: vendor.id }, 'ARCHIVED', 1);

    const pages = await allPages<{ id: string; action: string; target: { kind: string; id: string; name: string }; created_at: string; created_by: { name: string } }>(client, 'activity');
    expect(pages.map((page) => page.length)).toEqual([10, 10, 10, 3]);
    const rows = pages.flat();
    expect(new Set(rows.map((row) => row.id)).size).toBe(33);
    expect(rows[0]).toMatchObject({ action: 'ARCHIVED', target: { kind: 'vendor', id: vendor.id, name: 'Mehta Carpentry' }, created_by: { name: 'Asha Admin' } });
    expect(rows[1]).toMatchObject({ action: 'EDITED', target: { kind: 'project', id: project.id, name: 'Lake House' } });
    const times = rows.map((row) => new Date(row.created_at).getTime());
    expect(times).toEqual([...times].sort((a, b) => b - a));
  });

  // Feature 003 FR-017 lets all three roles view advance amounts; the feed follows the same ADVANCE_VIEWERS list on every page.
  it('shows client-advance entries to every role allowed to see them, on every page', async () => {
    const project = await createProject(admin.id, 'Lake House', 'ACTIVE');
    const advance = await createAdvance({ projectId: project.id, amount: '50000.00', receivedOn: dayOffset(-1), actorId: admin.id });
    await prisma.historyEntry.deleteMany();
    for (let minutes = 30; minutes >= 15; minutes -= 1) await history({ projectId: project.id }, 'EDITED', minutes);
    await history({ clientAdvanceId: advance.id }, 'CREATED', 40);
    await createUser({ email: 'office@example.com', role: 'OFFICE_TEAM', actorId: admin.id });
    await createUser({ email: 'accounts@example.com', role: 'ACCOUNTANT', actorId: admin.id });
    for (const agent of [client, (await signIn('accounts@example.com')).client, (await signIn('office@example.com')).client]) {
      const rows = (await allPages<{ target: { kind: string } }>(agent, 'activity')).flat();
      expect(rows.map((row) => row.target.kind).filter((kind) => kind === 'client_advance')).toEqual(['client_advance']);
      expect(rows[rows.length - 1].target.kind).toBe('client_advance');
    }
  });
});

describe('recently updated projects feed (FR-026, FR-034, SET-33)', () => {
  it('orders active projects by their newest change to the project, sections, assignments, links, milestones or tasks', async () => {
    const category = await createCategory(admin.id, 'Carpentry');
    const vendor = await createVendor(admin.id, { name: 'Mehta Carpentry', phone: '9000000811', categoryId: category.id });
    const projects: { id: string }[] = [];
    for (const letter of ['A', 'B', 'C', 'D', 'E', 'F', 'G']) projects.push(await createProject(admin.id, `Project ${letter}`, 'ACTIVE'));
    for (const [index, project] of projects.entries()) await prisma.project.update({ where: { id: project.id }, data: { updatedAt: at(1000 + index) } });
    // Newest changes: a milestone on C, a task on E, a section on F, a section assignment on A, a link on G.
    await prisma.milestone.create({ data: { projectId: projects[2].id, name: 'Tiling', createdById: admin.id, updatedById: admin.id, updatedAt: at(10) } });
    await prisma.task.create({ data: { projectId: projects[4].id, name: 'Paint', createdById: admin.id, updatedById: admin.id, updatedAt: at(5) } });
    await prisma.projectSection.create({ data: { projectId: projects[5].id, name: 'Execution', position: 0, createdById: admin.id, updatedById: admin.id, updatedAt: at(20) } });
    const sectionA = await prisma.projectSection.create({ data: { projectId: projects[0].id, name: 'Execution', position: 0, createdById: admin.id, updatedById: admin.id, updatedAt: at(800) } });
    await prisma.sectionAssignment.create({ data: { sectionId: sectionA.id, vendorId: vendor.id, createdById: admin.id, updatedById: admin.id, updatedAt: at(2) } });
    await prisma.vendorProjectLink.create({ data: { vendorId: vendor.id, projectId: projects[6].id, createdById: admin.id, updatedById: admin.id, updatedAt: at(30) } });
    const archived = await createProject(admin.id, 'Archived Recent', 'ACTIVE');
    await prisma.project.update({ where: { id: archived.id }, data: { archived: true } });

    const rows = (await client.get('/api/dashboard/feeds/recently-updated')).body.items as { name: string; updated_at: string }[];
    expect(rows.map((row) => row.name)).toEqual(['Project A', 'Project E', 'Project C', 'Project F', 'Project G', 'Project B', 'Project D']);
    expect(new Date(rows[0].updated_at).getTime()).toBeGreaterThan(at(3).getTime());
  });

  it('pages to the end without repeating a project changed between pages', async () => {
    const projects: { id: string }[] = [];
    for (let index = 0; index < 23; index += 1) {
      const project = await createProject(admin.id, `Project ${String(index).padStart(2, '0')}`, 'ACTIVE');
      await prisma.project.update({ where: { id: project.id }, data: { updatedAt: at(100 + index) } });
      projects.push(project);
    }
    // Two projects with the same latest change time, ordered by name.
    await prisma.project.update({ where: { id: projects[9].id }, data: { updatedAt: at(108) } });
    const pages = await allPages<{ id: string; name: string }>(client, 'recently-updated', async (pageIndex) => {
      // Project 00 (already shown) and Project 20 (not yet shown) change after the first page.
      if (pageIndex === 1) for (const index of [0, 20]) await prisma.project.update({ where: { id: projects[index].id }, data: { description: 'changed' } });
    });
    const rows = pages.flat();
    expect(new Set(rows.map((row) => row.id)).size).toBe(rows.length);
    // Project 20 changed after the panel opened: it is left for the next load, where it comes first.
    expect(rows.map((row) => row.name)).not.toContain('Project 20');
    expect(rows).toHaveLength(22);
    const reloaded = (await client.get('/api/dashboard/feeds/recently-updated')).body.items as { name: string }[];
    expect(reloaded.slice(0, 2).map((row) => row.name).sort()).toEqual(['Project 00', 'Project 20']);
  });

  // D-02 (2026-12-07): stored change times come from the clock that writes them, which can run a few milliseconds ahead of
  // the API's own clock. The first page must not compare them with the API's clock, or a project changed just before
  // the panel loads is left out. The stored time below is set ahead on purpose so the case is not left to timing.
  it('lists a project whose stored change time is ahead of the API clock on the first page, and pages from it without repeats (D-02)', async () => {
    const projects = await Promise.all(Array.from({ length: 12 }, (_, i) => createProject(admin.id, `Project ${String(i).padStart(2, '0')}`)));
    for (const [i, project] of projects.entries()) await prisma.project.update({ where: { id: project.id }, data: { updatedAt: at(60 + i) } });
    await prisma.project.update({ where: { id: projects[5].id }, data: { updatedAt: new Date(Date.now() + 5_000) } });

    const first = (await client.get('/api/dashboard/feeds/recently-updated')).body as { items: { name: string }[]; next_cursor: string | null };
    expect(first.items[0].name).toBe('Project 05');
    const pages = await allPages<{ id: string }>(client, 'recently-updated', async (pageIndex) => {
      // A project changed after the first page waits for the next load, as before.
      if (pageIndex === 1) await prisma.project.update({ where: { id: projects[11].id }, data: { updatedAt: new Date(Date.now() + 10_000) } });
    });
    const ids = pages.flat().map((row) => row.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids).toHaveLength(11);
    expect(ids).not.toContain(projects[11].id);
  });

  it('carries the same VM-002 progress and FR-017 health as the project overview for every row (SET-33)', async () => {
    const lake = (await client.post('/api/projects').send({ name: 'Lake House', status: 'ACTIVE', expected_completion_date: dayOffset(-1) })).body as { id: string };
    await milestoneWith(client, lake.id, { target: dayOffset(-3), tasks: ['DONE', 'DONE', 'IN_PROGRESS'] });
    await milestoneWith(client, lake.id, { target: dayOffset(4), tasks: ['NOT_STARTED'], archived: true });
    const studio = (await client.post('/api/projects').send({ name: 'Studio', status: 'PLANNED' })).body as { id: string };
    const done = (await client.post('/api/projects').send({ name: 'Done Flat', status: 'COMPLETED' })).body as { id: string };
    await milestoneWith(client, done.id, { tasks: ['DONE'] });

    const rows = (await client.get('/api/dashboard/feeds/recently-updated')).body.items as { id: string; status: string; progress: unknown; health: string }[];
    expect(rows).toHaveLength(3);
    for (const row of rows) {
      const overview = (await client.get(`/api/projects/${row.id}`)).body;
      expect({ status: row.status, progress: row.progress, health: row.health }).toEqual({ status: overview.status, progress: overview.progress, health: overview.health });
    }
    expect(rows.find((row) => row.id === lake.id)).toMatchObject({ progress: { done: 2, total: 3, percent: 67 }, health: 'DELAYED' });
    expect(rows.find((row) => row.id === studio.id)).toMatchObject({ progress: { done: 0, total: 0, percent: 0 }, health: 'ONGOING' });
    expect(rows.find((row) => row.id === done.id)).toMatchObject({ health: 'COMPLETED' });
  });
});
