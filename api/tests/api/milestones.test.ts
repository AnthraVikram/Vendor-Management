import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import { app, resetDatabase } from '../helpers';
import { addMilestone, addTask, vm002Setup } from '../milestone-fixtures';

// VM-002 T007: milestone lifecycle (FR-001 to FR-003, FR-008 to FR-010, FR-062).
describe('milestones', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('creates a milestone with only a name: empty, Not Started, 0%, never Completed (US1-1, FR-003)', async () => {
    const { client, project } = await vm002Setup();
    const created = await client.post(`/api/projects/${project.id}/milestones`).send({ name: '  Civil works  ' });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      project_id: project.id,
      name: 'Civil works',
      description: null,
      target_date: null,
      status: 'NOT_STARTED',
      progress: { done: 0, total: 0, percent: 0 },
      overdue_days: null,
      responsible_kind: 'NONE',
      vendors: [],
      archived: false,
      created_by: { name: 'Asha Admin' },
    });
  });

  it('requires a name and refuses a target date that is not a real date (FR-002, FR-008)', async () => {
    const { client, project } = await vm002Setup();
    const blank = await client.post(`/api/projects/${project.id}/milestones`).send({ name: '   ' });
    expect(blank.status).toBe(400);
    expect(blank.body.fields).toMatchObject({ name: 'Name is required.' });
    const badDate = await client.post(`/api/projects/${project.id}/milestones`).send({ name: 'Civil works', target_date: '2026-02-30' });
    expect(badDate.status).toBe(400);
    expect(badDate.body.fields.target_date).toBeTruthy();
    expect(await prisma.milestone.count()).toBe(0);
  });

  it('keeps an optional description and target date, and edits them with old and new values in history (FR-062)', async () => {
    const { client, project } = await vm002Setup();
    const created = await addMilestone(client, project.id, { name: 'Civil works', description: 'Walls and floors', target_date: '2026-12-30' });
    const edited = await client.patch(`/api/milestones/${created.id}`).send({ name: 'Civil works complete', target_date: '2027-01-05' });
    expect(edited.status).toBe(200);
    expect(edited.body).toMatchObject({ name: 'Civil works complete', description: 'Walls and floors', target_date: '2027-01-05' });

    const entries = await prisma.historyEntry.findMany({ where: { projectId: project.id }, orderBy: { createdAt: 'asc' } });
    expect(entries.map((entry) => entry.action)).toEqual(['CREATED', 'EDITED']);
    expect(entries[0].details).toMatchObject({ milestone: { id: created.id, name: 'Civil works' } });
    expect(entries[1].changes).toEqual({
      name: { from: 'Civil works', to: 'Civil works complete' },
      target_date: { from: '2026-12-30', to: '2027-01-05' },
    });
  });

  it('clears the target date, and records nothing when nothing changed', async () => {
    const { client, project } = await vm002Setup();
    const created = await addMilestone(client, project.id, { target_date: '2026-12-30' });
    expect((await client.patch(`/api/milestones/${created.id}`).send({ target_date: null })).body.target_date).toBeNull();
    await client.patch(`/api/milestones/${created.id}`).send({ name: created.name });
    expect(await prisma.historyEntry.count({ where: { action: 'EDITED' } })).toBe(1);
  });

  it('archives and restores; an archived milestone stays readable and refuses changes until restored (FR-009)', async () => {
    const { client, project } = await vm002Setup();
    const milestone = await addMilestone(client, project.id);
    const task = await addTask(client, project.id, { milestone_id: milestone.id });

    const archived = await client.post(`/api/milestones/${milestone.id}/archive`);
    expect(archived.status).toBe(200);
    expect(archived.body.archived).toBe(true);

    for (const attempt of [
      () => client.patch(`/api/milestones/${milestone.id}`).send({ name: 'Renamed' }),
      () => client.post(`/api/projects/${project.id}/tasks`).send({ name: 'New task', milestone_id: milestone.id }),
      () => client.post(`/api/tasks/${task.id}/status`).send({ status: 'IN_PROGRESS' }),
      () => client.put(`/api/milestones/${milestone.id}/responsibility`).send({ kind: 'FIRM_TEAM' }),
    ]) {
      const refused = await attempt();
      expect(refused.status).toBe(409);
      expect(refused.body.code).toBe('MILESTONE_ARCHIVED');
    }

    const board = await client.get(`/api/projects/${project.id}/board`);
    expect(board.body.milestones).toEqual([]);
    expect(board.body.archived_milestones.map((row: { id: string }) => row.id)).toEqual([milestone.id]);

    expect((await client.post(`/api/milestones/${milestone.id}/restore`)).body.archived).toBe(false);
    expect((await client.patch(`/api/milestones/${milestone.id}`).send({ name: 'Renamed' })).status).toBe(200);
    const actions = (await prisma.historyEntry.findMany({ where: { projectId: project.id }, orderBy: { createdAt: 'asc' } })).map((entry) => entry.action);
    expect(actions).toEqual(['CREATED', 'CREATED', 'ARCHIVED', 'RESTORED', 'EDITED']);
  });

  it('keeps milestones readable on an archived project and refuses ordinary changes (FR-010)', async () => {
    const { client, project } = await vm002Setup();
    const milestone = await addMilestone(client, project.id);
    await prisma.project.update({ where: { id: project.id }, data: { archived: true } });
    expect((await client.get(`/api/projects/${project.id}/board`)).body.milestones).toHaveLength(1);
    for (const attempt of [
      () => client.post(`/api/projects/${project.id}/milestones`).send({ name: 'Another' }),
      () => client.patch(`/api/milestones/${milestone.id}`).send({ name: 'Renamed' }),
      () => client.post(`/api/milestones/${milestone.id}/archive`),
    ]) {
      const refused = await attempt();
      expect(refused.status).toBe(409);
      expect(refused.body.code).toBe('PROJECT_ARCHIVED');
    }
  });

  it('treats a project as active when not archived, whatever its status (VM-004 definition)', async () => {
    const { client, project } = await vm002Setup();
    await prisma.project.update({ where: { id: project.id }, data: { status: 'COMPLETED' } });
    expect((await client.post(`/api/projects/${project.id}/milestones`).send({ name: 'Snag list' })).status).toBe(201);
  });

  it('lets every staff role manage milestones (spec section 4) and refuses signed-out requests', async () => {
    for (const role of ['OFFICE_TEAM', 'ACCOUNTANT'] as const) {
      await resetDatabase();
      const { client, project } = await vm002Setup(role);
      const milestone = await addMilestone(client, project.id);
      expect((await client.patch(`/api/milestones/${milestone.id}`).send({ description: 'Checked' })).status).toBe(200);
      expect((await client.post(`/api/milestones/${milestone.id}/archive`)).status).toBe(200);
      expect((await client.post(`/api/milestones/${milestone.id}/restore`)).status).toBe(200);
    }
    await resetDatabase();
    const { project } = await vm002Setup();
    const anonymous = request(app);
    expect((await anonymous.post(`/api/projects/${project.id}/milestones`).send({ name: 'X' })).status).toBe(401);
    expect((await anonymous.get(`/api/projects/${project.id}/board`)).status).toBe(401);
  });

  it('returns 404 for an unknown project or milestone', async () => {
    const { client } = await vm002Setup();
    const missing = '00000000-0000-4000-8000-000000000000';
    expect((await client.post(`/api/projects/${missing}/milestones`).send({ name: 'X' })).status).toBe(404);
    expect((await client.patch(`/api/milestones/${missing}`).send({ name: 'X' })).status).toBe(404);
  });
});
