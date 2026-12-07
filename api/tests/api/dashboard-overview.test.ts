import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import {
  app,
  createCategory,
  createProject,
  createUser,
  createVendor,
  resetDatabase,
  signIn,
} from '../helpers';

// Feature 005 US3 (T029): the dashboard overview — counts, progress, recently updated projects and recent activity
// (US3-1 to US3-4, US3-7, FR-020 to FR-025). Every figure comes from the saved records.

type Agent = Awaited<ReturnType<typeof signIn>>['client'];

let admin: { id: string };
let client: Agent;

// VM-004 (FR-016, FR-023, FR-026; SC-005): progress is VM-002's, from tasks, so these helpers make tasks where the
// Feature 005 tests made timeline items. Standalone tasks count (VM-002-FR-030).
async function items(projectId: string, done: number, open: number) {
  for (let index = 0; index < done + open; index += 1) {
    await prisma.task.create({ data: { projectId, name: `Task ${index}`, status: index < done ? 'DONE' : 'NOT_STARTED', createdById: admin.id, updatedById: admin.id } });
  }
}

beforeEach(async () => {
  await resetDatabase();
  admin = await createUser({ email: 'admin@example.com', name: 'Asha Admin' });
  client = (await signIn('admin@example.com')).client;
});

describe('dashboard counts (US3-1, FR-020)', () => {
  it('counts vendors and projects from the saved records, each project once whatever its sections', async () => {
    const category = await createCategory(admin.id, 'Carpentry');
    const mehta = await createVendor(admin.id, { name: 'Mehta Carpentry', phone: '9000000801', categoryId: category.id });
    await createVendor(admin.id, { name: 'Rao Electrical', phone: '9000000802', categoryId: category.id });
    const old = await createVendor(admin.id, { name: 'Old Glass', phone: '9000000803', categoryId: category.id });
    await prisma.vendor.update({ where: { id: old.id }, data: { archived: true } });

    // One vendor in two sections of a project still counts as one vendor (no double counting).
    const lake = (await client.post('/api/projects').send({ name: 'Lake House', status: 'ACTIVE' })).body as { id: string };
    const detail = (await client.get(`/api/projects/${lake.id}`)).body as { sections: { id: string }[] };
    await client.post(`/api/sections/${detail.sections[0].id}/assignments`).send({ vendor_id: mehta.id });
    await client.post(`/api/sections/${detail.sections[1].id}/assignments`).send({ vendor_id: mehta.id });
    await items(lake.id, 1, 1);

    const halfway = await createProject(admin.id, 'Hill Villa', 'ON_HOLD');
    await items(halfway.id, 2, 2);
    const notStarted = await createProject(admin.id, 'Studio', 'PLANNED');
    await items(notStarted.id, 0, 2);
    const finished = await createProject(admin.id, 'All Done', 'ACTIVE');
    await items(finished.id, 2, 0);
    await createProject(admin.id, 'No Items', 'ACTIVE');
    const closed = await createProject(admin.id, 'Closed Early', 'COMPLETED');
    await items(closed.id, 1, 1);
    const shelved = await createProject(admin.id, 'Shelved', 'ACTIVE');
    await items(shelved.id, 1, 1);
    await prisma.project.update({ where: { id: shelved.id }, data: { archived: true } });

    const response = await client.get('/api/dashboard/overview');
    expect(response.status).toBe(200);
    expect(response.body.counts).toEqual({
      vendors_all: 3,
      vendors_archived: 1,
      projects_not_archived: 6,
      // Lake House 50% and Hill Villa 50%; not 0%, 100%, no items, Completed or archived.
      projects_in_progress: 2,
      projects_archived: 1,
    });
    // VM-004-FR-035: health over non-archived projects, and each part opens the projects with that health (SC-001).
    expect(response.body.health).toEqual({ ONGOING: 5, DELAYED: 0, COMPLETED: 1 });
    for (const [health, count] of Object.entries(response.body.health as Record<string, number>)) {
      expect((await client.get('/api/projects').query({ health })).body, health).toHaveLength(count);
    }
    expect((await client.get('/api/projects').query({ health: 'LATE' })).status).toBe(400);
  });

  // VM-004 (SC-005): replaces "leaves the Feature 003 summary and the Feature 004 dashboard responses as they were".
  // The summary is unchanged (FR-024, FR-025); the dashboard now returns milestones (FR-019) and the overview no longer
  // carries the two lists the bottom panels page through (FR-034).
  it('keeps the Feature 003 summary as it was and gives the VM-004 dashboard and overview shapes (FR-024, FR-025, FR-034)', async () => {
    const summary = await client.get('/api/dashboard/summary');
    expect(Object.keys(summary.body.vendors)).toEqual(['active']);
    expect(Object.keys(summary.body.projects).sort()).toEqual(['ACTIVE', 'COMPLETED', 'ON_HOLD', 'PLANNED']);
    const dashboard = await client.get('/api/dashboard');
    expect(Object.keys(dashboard.body).sort()).toEqual(['attention_projects', 'milestones', 'today']);
    const overview = await client.get('/api/dashboard/overview');
    expect(Object.keys(overview.body).sort()).toEqual(['counts', 'health', 'progress']);
  });
});

describe('project progress (US3-2, US3-3, FR-022)', () => {
  it('lists up to 10 open projects with tasks, lowest percentage first, from VM-002 progress over non-archived tasks', async () => {
    for (const [index, done] of [3, 0, 1, 2, 4, 1, 2, 3, 0, 1, 2].entries()) {
      const project = await createProject(admin.id, `Project ${String(index).padStart(2, '0')}`, 'ACTIVE');
      await items(project.id, done, 4 - done);
    }
    const withArchivedItem = await createProject(admin.id, 'Archived Item', 'ACTIVE');
    await items(withArchivedItem.id, 1, 1);
    await prisma.task.create({ data: { projectId: withArchivedItem.id, name: 'Dropped', status: 'NOT_STARTED', archived: true, createdById: admin.id, updatedById: admin.id } });
    await createProject(admin.id, 'No Items', 'ACTIVE');
    const completed = await createProject(admin.id, 'Completed One', 'COMPLETED');
    await items(completed.id, 0, 1);

    const { progress } = (await client.get('/api/dashboard/overview')).body as { progress: { name: string; done: number; total: number; percent: number; health: string; status: string }[] };
    expect(progress).toHaveLength(10);
    expect(progress.map((row) => row.percent)).toEqual([...progress.map((row) => row.percent)].sort((a, b) => a - b));
    expect(progress[0]).toMatchObject({ done: 0, total: 4, percent: 0, status: 'ACTIVE' });
    expect(progress[0].health).toBeDefined();
    const names = progress.map((row) => row.name);
    expect(names).not.toContain('No Items');
    expect(names).not.toContain('Completed One');
    // An archived task is not counted: 1 of 2, so 50%.
    expect(progress.find((row) => row.name === 'Archived Item')).toMatchObject({ done: 1, total: 2, percent: 50 });
  });

  it('rounds the percentage to a whole number', async () => {
    const project = await createProject(admin.id, 'Thirds', 'ACTIVE');
    await items(project.id, 1, 2);
    const { progress } = (await client.get('/api/dashboard/overview')).body as { progress: { percent: number }[] };
    expect(progress[0].percent).toBe(33);
  });
});

// VM-004 (SC-005): "recently updated projects" and "recent activity" moved with their lists to the paged feeds;
// their cases are kept and extended in dashboard-feeds.test.ts.

describe('access', () => {
  it('refuses signed-out requests to the overview and the summary', async () => {
    expect((await request(app).get('/api/dashboard/overview')).status).toBe(401);
    expect((await request(app).get('/api/dashboard/summary')).status).toBe(401);
    for (const feed of ['delays-issues', 'activity', 'recently-updated']) expect((await request(app).get(`/api/dashboard/feeds/${feed}`)).status).toBe(401);
  });
});
