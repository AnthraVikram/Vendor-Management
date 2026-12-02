import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { resetDatabase, signIn } from '../helpers';
import { addMilestone, addTask, move, vm002Setup } from '../milestone-fixtures';

// VM-002 T018: overdue at the IST day boundary, computed on read (FR-033 to FR-038).
// Moving the clock days ahead ends the session, so each read signs in again at the new time.
async function boardAt(_client: Awaited<ReturnType<typeof vm002Setup>>['client'], projectId: string, iso: string) {
  vi.setSystemTime(new Date(iso));
  const { client } = await signIn('admin@example.com');
  const response = await client.get(`/api/projects/${projectId}/board`);
  expect(response.status).toBe(200);
  return response.body;
}

describe('overdue milestones (US-06)', () => {
  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-25T06:00:00Z'));
    await resetDatabase();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('flags a milestone the day after its target date in IST, with days overdue (US6-2, FR-033, FR-034)', async () => {
    const { client, project } = await vm002Setup();
    const milestone = await addMilestone(client, project.id, { target_date: '2026-12-01' });
    // 23:59:59 IST on the target date: not overdue. 00:00 IST the next day: 1 day overdue.
    expect((await boardAt(client, project.id, '2026-12-01T18:29:59Z')).milestones[0].overdue_days).toBeNull();
    const next = await boardAt(client, project.id, '2026-12-01T18:30:00Z');
    expect(next.milestones[0]).toMatchObject({ id: milestone.id, overdue_days: 1 });
    expect(next.summary.overdue_milestones).toBe(1);
    expect((await boardAt(client, project.id, '2026-12-13T06:00:00Z')).milestones[0].overdue_days).toBe(12);
  });

  it('never flags a Completed milestone, and flags it again when reopened (US6-3, FR-035)', async () => {
    const { client, project } = await vm002Setup();
    await addMilestone(client, project.id, { target_date: '2026-11-20' });
    const milestoneId = (await boardAt(client, project.id, '2026-11-25T06:00:00Z')).milestones[0].id;
    const task = await addTask(client, project.id, { milestone_id: milestoneId });
    await move(client, task.id, 'DONE');
    expect((await boardAt(client, project.id, '2026-12-02T06:00:00Z')).milestones[0]).toMatchObject({ status: 'COMPLETED', overdue_days: null });
    await move((await signIn('admin@example.com')).client, task.id, 'IN_PROGRESS');
    expect((await boardAt(client, project.id, '2026-12-02T06:00:00Z')).milestones[0]).toMatchObject({ status: 'IN_PROGRESS', overdue_days: 12 });
  });

  it('gives tasks no overdue or missing-update flag, and an overdue milestone lists its incomplete tasks (FR-036, FR-037)', async () => {
    const { client, project } = await vm002Setup();
    const milestone = await addMilestone(client, project.id, { target_date: '2026-11-20' });
    const done = await addTask(client, project.id, { name: 'Done one', milestone_id: milestone.id });
    await addTask(client, project.id, { name: 'Open one', milestone_id: milestone.id });
    await move(client, done.id, 'DONE');
    const board = await boardAt(client, project.id, '2026-12-02T06:00:00Z');
    const [row] = board.milestones;
    expect(row.overdue_days).toBe(12);
    expect(row.tasks.filter((task: { status: string }) => task.status !== 'DONE').map((task: { name: string }) => task.name)).toEqual(['Open one']);
    for (const task of row.tasks) {
      expect(Object.keys(task).filter((key) => /overdue|missing|flag|deadline|planned|target_date/.test(key))).toEqual([]);
    }
  });

  it('cannot be set by staff: overdue is not an editable field (FR-038)', async () => {
    const { client, project } = await vm002Setup();
    const milestone = await addMilestone(client, project.id, { target_date: '2026-11-20' });
    expect((await client.patch(`/api/milestones/${milestone.id}`).send({ overdue_days: 0 })).status).toBe(400);
  });
});
