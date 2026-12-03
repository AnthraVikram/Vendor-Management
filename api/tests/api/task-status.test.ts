import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import { createUser, resetDatabase, signIn } from '../helpers';
import { addMilestone, addTask, move, vm002Setup } from '../milestone-fixtures';

// VM-002 T011, T012: status moves, permanent history and the board (FR-016 to FR-024, FR-028).
describe('task status moves', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('records every move permanently with old and new status, actor and time (US3-6, US3-7, FR-016)', async () => {
    const { client, project } = await vm002Setup();
    const task = await addTask(client, project.id);
    const moved = await move(client, task.id, 'IN_PROGRESS');
    expect(moved.status).toBe(200);
    expect(moved.body.task).toMatchObject({ id: task.id, status: 'IN_PROGRESS' });
    expect(moved.body.project_progress).toEqual({ done: 0, total: 1, percent: 0 });
    await move(client, task.id, 'DONE');

    const history = await client.get(`/api/tasks/${task.id}/history`);
    expect(history.status).toBe(200);
    expect(history.body.status_changes).toEqual([
      expect.objectContaining({ old_status: 'NOT_STARTED', new_status: 'IN_PROGRESS', source: 'STAFF', created_by: expect.objectContaining({ name: 'Asha Admin' }) }),
      expect.objectContaining({ old_status: 'IN_PROGRESS', new_status: 'DONE', source: 'STAFF' }),
    ]);
    expect(history.body.status_changes[0].created_at).toBeTruthy();
  });

  it('corrects a wrong move with a new entry, never by editing the earlier one (FR-017)', async () => {
    const { client, project } = await vm002Setup();
    const task = await addTask(client, project.id);
    await move(client, task.id, 'DONE');
    const first = await prisma.taskStatusChange.findFirstOrThrow({ where: { taskId: task.id } });
    await move(client, task.id, 'NOT_STARTED');
    const rows = await prisma.taskStatusChange.findMany({ where: { taskId: task.id }, orderBy: { seq: 'asc' } });
    expect(rows).toHaveLength(2);
    expect(rows[0]).toEqual(first);
    expect(rows[1]).toMatchObject({ oldStatus: 'DONE', newStatus: 'NOT_STARTED' });
  });

  it('refuses an unknown status and keeps the previous one (US3-8)', async () => {
    const { client, project } = await vm002Setup();
    const task = await addTask(client, project.id);
    const refused = await client.post(`/api/tasks/${task.id}/status`).send({ status: 'COMPLETED' });
    expect(refused.status).toBe(400);
    expect((await prisma.task.findUniqueOrThrow({ where: { id: task.id } })).status).toBe('NOT_STARTED');
    expect(await prisma.taskStatusChange.count()).toBe(0);
  });

  it('records nothing when the task already has that status', async () => {
    const { client, project } = await vm002Setup();
    const task = await addTask(client, project.id);
    const same = await move(client, task.id, 'NOT_STARTED');
    expect(same.status).toBe(200);
    expect(await prisma.taskStatusChange.count()).toBe(0);
  });

  it('handles two people moving the same task at once: one change, both see the final status (row locks)', async () => {
    const { client, project, admin } = await vm002Setup();
    const milestone = await addMilestone(client, project.id);
    const task = await addTask(client, project.id, { milestone_id: milestone.id });
    await createUser({ email: 'omar@example.com', role: 'OFFICE_TEAM', actorId: admin.id });
    const second = (await signIn('omar@example.com')).client;
    const results = await Promise.all([move(client, task.id, 'DONE'), move(second, task.id, 'DONE')]);
    expect(results.map((result) => result.status)).toEqual([200, 200]);
    expect(await prisma.taskStatusChange.count({ where: { taskId: task.id } })).toBe(1);
    expect(await prisma.milestoneStatusChange.count({ where: { milestoneId: milestone.id } })).toBe(1);
  });

  it('keeps concurrent moves of different tasks consistent with the derived milestone status', async () => {
    const { client, project } = await vm002Setup();
    const milestone = await addMilestone(client, project.id);
    const tasks = await Promise.all([1, 2, 3].map((n) => addTask(client, project.id, { name: `Task ${n}`, milestone_id: milestone.id })));
    await Promise.all(tasks.map((task) => move(client, task.id, 'DONE')));
    const changes = await prisma.milestoneStatusChange.findMany({ where: { milestoneId: milestone.id }, orderBy: { seq: 'asc' } });
    expect(changes.map((change) => [change.oldStatus, change.newStatus])).toEqual([
      ['NOT_STARTED', 'IN_PROGRESS'],
      ['IN_PROGRESS', 'COMPLETED'],
    ]);
  });
});

describe('the project board (US-03, FR-018 to FR-024)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('returns milestones with status, progress, overdue, vendors and tasks; standalone tasks; project progress and summary', async () => {
    const { client, project, vendor } = await vm002Setup();
    const civil = await addMilestone(client, project.id, { name: 'Civil works', target_date: '2020-01-10' });
    const kitchen = await addMilestone(client, project.id, { name: 'Modular kitchen' });
    await client.put(`/api/milestones/${civil.id}/responsibility`).send({ kind: 'VENDORS', vendor_ids: [vendor.id] });
    const wall = await addTask(client, project.id, { name: 'Plaster', milestone_id: civil.id });
    await addTask(client, project.id, { name: 'Floor base', milestone_id: civil.id });
    const cleaning = await addTask(client, project.id, { name: 'Arrange site cleaning' });
    await move(client, wall.id, 'DONE');
    await move(client, cleaning.id, 'IN_PROGRESS');

    const board = await client.get(`/api/projects/${project.id}/board`);
    expect(board.status).toBe(200);
    expect(board.body.project).toMatchObject({ id: project.id, name: 'Lakeside villa', archived: false });
    expect(board.body.progress).toEqual({ done: 1, total: 3, percent: 33 });
    expect(board.body.summary).toEqual({ milestones_total: 2, milestones_completed: 0, overdue_milestones: 1, tasks_total: 3, tasks_done: 1 });
    const [first, second] = board.body.milestones;
    expect(first).toMatchObject({
      id: civil.id,
      status: 'IN_PROGRESS',
      progress: { done: 1, total: 2, percent: 50 },
      responsible_kind: 'VENDORS',
      vendors: [{ id: vendor.id, name: 'Sri Electricals', archived: false }],
    });
    expect(first.overdue_days).toBeGreaterThan(0);
    expect(first.tasks.map((task: { name: string; status: string }) => [task.name, task.status])).toEqual([
      ['Plaster', 'DONE'],
      ['Floor base', 'NOT_STARTED'],
    ]);
    expect(second).toMatchObject({ id: kitchen.id, status: 'NOT_STARTED', progress: { done: 0, total: 0, percent: 0 }, overdue_days: null, tasks: [] });
    expect(board.body.standalone_tasks).toEqual([expect.objectContaining({ id: cleaning.id, status: 'IN_PROGRESS', responsible: { kind: 'FIRM_TEAM', vendors: [] } })]);
    expect(board.body.recent_changes[0]).toMatchObject({ task: { id: cleaning.id, name: 'Arrange site cleaning' }, new_status: 'IN_PROGRESS', created_by: { name: 'Asha Admin' } });
  });

  it('orders milestones by target date, undated after (FR-032)', async () => {
    const { client, project } = await vm002Setup();
    await addMilestone(client, project.id, { name: 'Handover' });
    await addMilestone(client, project.id, { name: 'Kitchen', target_date: '2026-12-15' });
    await addMilestone(client, project.id, { name: 'Civil', target_date: '2026-09-30' });
    const board = await client.get(`/api/projects/${project.id}/board`);
    expect(board.body.milestones.map((row: { name: string }) => row.name)).toEqual(['Civil', 'Kitchen', 'Handover']);
  });

  it('returns the milestone status history with the automatic marker, the triggering task and the actor (FR-028)', async () => {
    const { client, project } = await vm002Setup();
    const milestone = await addMilestone(client, project.id);
    const task = await addTask(client, project.id, { name: 'Plaster', milestone_id: milestone.id });
    await move(client, task.id, 'DONE');
    const history = await client.get(`/api/milestones/${milestone.id}/history`);
    expect(history.status).toBe(200);
    expect(history.body.status_changes).toEqual([
      expect.objectContaining({ old_status: 'NOT_STARTED', new_status: 'COMPLETED', automatic: true, trigger_task: { id: task.id, name: 'Plaster' }, created_by: expect.objectContaining({ name: 'Asha Admin' }) }),
    ]);
  });
});
