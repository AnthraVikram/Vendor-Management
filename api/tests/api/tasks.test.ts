import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import { resetDatabase } from '../helpers';
import { addMilestone, addTask, vm002Setup } from '../milestone-fixtures';

// VM-002 T009: task lifecycle (FR-011 to FR-015).
describe('tasks', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('creates a task under a milestone, Not Started, with no date and the milestone responsibility (US2-1, FR-013, FR-015)', async () => {
    const { client, project, vendor } = await vm002Setup();
    const milestone = await addMilestone(client, project.id);
    await client.put(`/api/milestones/${milestone.id}/responsibility`).send({ kind: 'VENDORS', vendor_ids: [vendor.id] });
    const created = await client.post(`/api/projects/${project.id}/tasks`).send({ name: 'Concealed wiring', description: 'First floor', milestone_id: milestone.id });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({
      project_id: project.id,
      milestone_id: milestone.id,
      name: 'Concealed wiring',
      description: 'First floor',
      status: 'NOT_STARTED',
      archived: false,
      responsible: { kind: 'VENDORS', vendors: [{ id: vendor.id, name: 'Sri Electricals', archived: false }] },
    });
    expect(Object.keys(created.body).filter((key) => /deadline|due|planned|target_date/.test(key))).toEqual([]);
  });

  it('creates a standalone task shown as Firm team (US2-2, FR-014, FR-015)', async () => {
    const { client, project } = await vm002Setup();
    const created = await addTask(client, project.id, { name: 'Arrange site cleaning' });
    expect(created.milestone_id).toBeNull();
    expect((created as unknown as { responsible: unknown }).responsible).toEqual({ kind: 'FIRM_TEAM', vendors: [] });
  });

  it('refuses a missing name, a task date, a direct vendor and a status other than Not Started (FR-008, FR-012, FR-013, FR-015)', async () => {
    const { client, project, vendor } = await vm002Setup();
    expect((await client.post(`/api/projects/${project.id}/tasks`).send({ name: '' })).status).toBe(400);
    expect((await client.post(`/api/projects/${project.id}/tasks`).send({ name: 'X', deadline: '2026-12-30' })).status).toBe(400);
    expect((await client.post(`/api/projects/${project.id}/tasks`).send({ name: 'X', vendor_id: vendor.id })).status).toBe(400);
    expect((await client.post(`/api/projects/${project.id}/tasks`).send({ name: 'X', status: 'DONE' })).status).toBe(400);
    expect(await prisma.task.count()).toBe(0);
  });

  it('refuses a milestone from another project', async () => {
    const { client, project, admin } = await vm002Setup();
    const otherProject = await prisma.project.create({ data: { name: 'Other', status: 'ACTIVE', createdById: admin.id, updatedById: admin.id } });
    const foreign = await addMilestone(client, otherProject.id);
    const refused = await client.post(`/api/projects/${project.id}/tasks`).send({ name: 'X', milestone_id: foreign.id });
    expect(refused.status).toBe(409);
    expect(refused.body.code).toBe('MILESTONE_NOT_ON_PROJECT');
  });

  it('edits name and description and moves a task between milestones or to standalone, with history', async () => {
    const { client, project } = await vm002Setup();
    const first = await addMilestone(client, project.id, { name: 'Civil works' });
    const second = await addMilestone(client, project.id, { name: 'Electrical' });
    const task = await addTask(client, project.id, { milestone_id: first.id });

    const moved = await client.patch(`/api/tasks/${task.id}`).send({ name: 'Wiring', milestone_id: second.id });
    expect(moved.status).toBe(200);
    expect(moved.body).toMatchObject({ name: 'Wiring', milestone_id: second.id });
    expect((await client.patch(`/api/tasks/${task.id}`).send({ milestone_id: null })).body.milestone_id).toBeNull();

    const edits = await prisma.historyEntry.findMany({ where: { projectId: project.id, action: 'EDITED' }, orderBy: { createdAt: 'asc' } });
    expect(edits[0].changes).toEqual({ name: { from: 'Concealed wiring', to: 'Wiring' }, milestone: { from: 'Civil works', to: 'Electrical' } });
    expect(edits[1].changes).toEqual({ milestone: { from: 'Electrical', to: null } });
    expect(edits[0].details).toMatchObject({ task: { id: task.id, name: 'Wiring' } });
  });

  it('archives and restores a task; an archived task stays readable and refuses status moves (FR-011)', async () => {
    const { client, project } = await vm002Setup();
    const task = await addTask(client, project.id);
    expect((await client.post(`/api/tasks/${task.id}/archive`)).body.archived).toBe(true);
    const refused = await client.post(`/api/tasks/${task.id}/status`).send({ status: 'DONE' });
    expect(refused.status).toBe(409);
    expect(refused.body.code).toBe('TASK_ARCHIVED');
    const board = await client.get(`/api/projects/${project.id}/board`);
    expect(board.body.standalone_tasks).toEqual([]);
    expect(board.body.archived_tasks.map((row: { id: string }) => row.id)).toEqual([task.id]);
    expect((await client.post(`/api/tasks/${task.id}/restore`)).body.archived).toBe(false);
    const actions = (await prisma.historyEntry.findMany({ where: { projectId: project.id }, orderBy: { createdAt: 'asc' } })).map((entry) => entry.action);
    expect(actions).toEqual(['CREATED', 'ARCHIVED', 'RESTORED']);
  });

  it('refuses task changes on an archived project but keeps tasks readable (FR-010, FR-061)', async () => {
    const { client, project } = await vm002Setup();
    const task = await addTask(client, project.id);
    await prisma.project.update({ where: { id: project.id }, data: { archived: true } });
    for (const attempt of [
      () => client.post(`/api/projects/${project.id}/tasks`).send({ name: 'X' }),
      () => client.patch(`/api/tasks/${task.id}`).send({ name: 'Y' }),
      () => client.post(`/api/tasks/${task.id}/archive`),
      () => client.post(`/api/tasks/${task.id}/status`).send({ status: 'DONE' }),
    ]) {
      expect((await attempt()).body.code).toBe('PROJECT_ARCHIVED');
    }
    expect((await client.get(`/api/projects/${project.id}/board`)).body.standalone_tasks).toHaveLength(1);
  });

  it('lets the Office Team and the Accountant manage tasks (spec section 4)', async () => {
    for (const role of ['OFFICE_TEAM', 'ACCOUNTANT'] as const) {
      await resetDatabase();
      const { client, project } = await vm002Setup(role);
      const task = await addTask(client, project.id);
      expect((await client.patch(`/api/tasks/${task.id}`).send({ description: 'Checked' })).status).toBe(200);
      expect((await client.post(`/api/tasks/${task.id}/status`).send({ status: 'DONE' })).status).toBe(200);
    }
  });
});
