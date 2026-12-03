import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import { resetDatabase } from '../helpers';
import { addMilestone, addTask, move, vm002Setup } from '../milestone-fixtures';

// VM-002 T015, T017: automatic milestone status, its history, and project progress (FR-025 to FR-031, SET-18, SET-19).
async function statusOf(client: Awaited<ReturnType<typeof vm002Setup>>['client'], projectId: string, milestoneId: string) {
  const board = await client.get(`/api/projects/${projectId}/board`);
  return [...board.body.milestones, ...board.body.archived_milestones].find((row: { id: string }) => row.id === milestoneId);
}

async function changes(milestoneId: string) {
  return (await prisma.milestoneStatusChange.findMany({ where: { milestoneId }, orderBy: { seq: 'asc' } })).map((row) => [row.oldStatus, row.newStatus, row.automatic]);
}

describe('automatic milestone status (US-04)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('moves to In Progress with the first started task and to Completed when all are Done (US4-1, US4-2)', async () => {
    const { client, project } = await vm002Setup();
    const milestone = await addMilestone(client, project.id);
    const a = await addTask(client, project.id, { name: 'A', milestone_id: milestone.id });
    const b = await addTask(client, project.id, { name: 'B', milestone_id: milestone.id });
    await move(client, a.id, 'IN_PROGRESS');
    expect((await statusOf(client, project.id, milestone.id)).status).toBe('IN_PROGRESS');
    await move(client, a.id, 'DONE');
    await move(client, b.id, 'DONE');
    expect(await statusOf(client, project.id, milestone.id)).toMatchObject({ status: 'COMPLETED', progress: { done: 2, total: 2, percent: 100 } });
    expect(await changes(milestone.id)).toEqual([
      ['NOT_STARTED', 'IN_PROGRESS', true],
      ['IN_PROGRESS', 'COMPLETED', true],
    ]);
  });

  it('reopens when a Done task is reopened: In Progress, or Not Started if all are Not Started (FR-027)', async () => {
    const { client, project } = await vm002Setup();
    const milestone = await addMilestone(client, project.id);
    const a = await addTask(client, project.id, { name: 'A', milestone_id: milestone.id });
    const b = await addTask(client, project.id, { name: 'B', milestone_id: milestone.id });
    await move(client, a.id, 'DONE');
    await move(client, b.id, 'DONE');
    await move(client, a.id, 'IN_PROGRESS');
    expect((await statusOf(client, project.id, milestone.id)).status).toBe('IN_PROGRESS');
    await move(client, a.id, 'NOT_STARTED');
    await move(client, b.id, 'NOT_STARTED');
    expect((await statusOf(client, project.id, milestone.id)).status).toBe('NOT_STARTED');
  });

  it('reopens a Completed milestone when a new task is added, recording the change against that task (US4-4)', async () => {
    const { client, project } = await vm002Setup();
    const milestone = await addMilestone(client, project.id);
    const a = await addTask(client, project.id, { name: 'A', milestone_id: milestone.id });
    await move(client, a.id, 'DONE');
    const added = await addTask(client, project.id, { name: 'Snag', milestone_id: milestone.id });
    expect((await statusOf(client, project.id, milestone.id)).status).toBe('IN_PROGRESS');
    const last = await prisma.milestoneStatusChange.findFirstOrThrow({ where: { milestoneId: milestone.id }, orderBy: { seq: 'desc' } });
    expect(last).toMatchObject({ oldStatus: 'COMPLETED', newStatus: 'IN_PROGRESS', triggerTaskId: added.id, automatic: true });
  });

  it('archiving every task returns the milestone to Not Started, 0%, with the change recorded (SET-19)', async () => {
    const { client, project } = await vm002Setup();
    const milestone = await addMilestone(client, project.id);
    const a = await addTask(client, project.id, { milestone_id: milestone.id });
    await move(client, a.id, 'DONE');
    await client.post(`/api/tasks/${a.id}/archive`);
    expect(await statusOf(client, project.id, milestone.id)).toMatchObject({ status: 'NOT_STARTED', progress: { done: 0, total: 0, percent: 0 } });
    expect((await changes(milestone.id)).at(-1)).toEqual(['COMPLETED', 'NOT_STARTED', true]);
    await client.post(`/api/tasks/${a.id}/restore`);
    expect((await changes(milestone.id)).at(-1)).toEqual(['NOT_STARTED', 'COMPLETED', true]);
  });

  it('moving a task between milestones updates and records both milestones', async () => {
    const { client, project } = await vm002Setup();
    const from = await addMilestone(client, project.id, { name: 'From' });
    const to = await addMilestone(client, project.id, { name: 'To' });
    const task = await addTask(client, project.id, { milestone_id: from.id });
    await move(client, task.id, 'DONE');
    await client.patch(`/api/tasks/${task.id}`).send({ milestone_id: to.id });
    expect((await statusOf(client, project.id, from.id)).status).toBe('NOT_STARTED');
    expect((await statusOf(client, project.id, to.id)).status).toBe('COMPLETED');
    expect((await changes(from.id)).at(-1)).toEqual(['COMPLETED', 'NOT_STARTED', true]);
    expect(await changes(to.id)).toEqual([['NOT_STARTED', 'COMPLETED', true]]);
  });

  it('offers no way to set a status or a percentage directly (FR-031)', async () => {
    const { client, project } = await vm002Setup();
    const milestone = await addMilestone(client, project.id);
    for (const body of [{ status: 'COMPLETED' }, { progress: 100 }, { percent: 100 }]) {
      expect((await client.patch(`/api/milestones/${milestone.id}`).send(body)).status).toBe(400);
    }
    expect((await client.post(`/api/projects/${project.id}/milestones`).send({ name: 'X', status: 'COMPLETED' })).status).toBe(400);
  });
});

describe('project progress (US-05, FR-030, SET-18)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('counts milestone and standalone tasks equally and is 0% with no tasks', async () => {
    const { client, project } = await vm002Setup();
    expect((await client.get(`/api/projects/${project.id}/board`)).body.progress).toEqual({ done: 0, total: 0, percent: 0 });
    const milestone = await addMilestone(client, project.id);
    const tasks = [
      await addTask(client, project.id, { name: 'A', milestone_id: milestone.id }),
      await addTask(client, project.id, { name: 'B', milestone_id: milestone.id }),
      await addTask(client, project.id, { name: 'C', milestone_id: milestone.id }),
      await addTask(client, project.id, { name: 'D' }),
      await addTask(client, project.id, { name: 'E' }),
    ];
    await move(client, tasks[0].id, 'DONE');
    const moved = await move(client, tasks[3].id, 'DONE');
    expect(moved.body.project_progress).toEqual({ done: 2, total: 5, percent: 40 });
  });

  it('leaves out archived tasks and tasks under an archived milestone', async () => {
    const { client, project } = await vm002Setup();
    const kept = await addMilestone(client, project.id, { name: 'Kept' });
    const dropped = await addMilestone(client, project.id, { name: 'Dropped' });
    const done = await addTask(client, project.id, { milestone_id: kept.id });
    await move(client, done.id, 'DONE');
    const archived = await addTask(client, project.id, { milestone_id: kept.id });
    await client.post(`/api/tasks/${archived.id}/archive`);
    await addTask(client, project.id, { milestone_id: dropped.id });
    await client.post(`/api/milestones/${dropped.id}/archive`);
    const board = await client.get(`/api/projects/${project.id}/board`);
    expect(board.body.progress).toEqual({ done: 1, total: 1, percent: 100 });
    expect(board.body.summary).toMatchObject({ milestones_total: 1, milestones_completed: 1, tasks_total: 1, tasks_done: 1 });
  });
});
