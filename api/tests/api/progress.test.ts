import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { app, createProject, createTimelineItem, createUser, dayOffset, indiaNoon, insertProgressUpdate, resetDatabase, signIn } from '../helpers';
import { prisma } from '../../src/db';

// VM-002 T029, T031 supersede the Feature 002 progress-update write tests: legacy progress is kept read-only and task
// status moves replace it (task-status.test.ts). Replaced here (named in the pull request): "records status, note, date,
// and author" and "marks Done with the date of that update" (now read from seeded legacy updates), "refuses a missing or
// unknown status" and "keeps two updates saved at the same time" (now task-status.test.ts), "refuses updates on an
// archived item or project" (every legacy write is refused) and "lets the Accountant record progress" (tasks.test.ts).

async function setup() {
  const admin = await createUser({ email: 'admin@example.com', name: 'Asha Admin' });
  const session = await signIn('admin@example.com');
  const project = await createProject(admin.id, 'Mehta Residence');
  const item = await createTimelineItem(admin.id, { projectId: project.id, name: 'False ceiling', deadline: dayOffset(10) });
  return { admin, session, project, item };
}

describe('legacy progress updates, read-only', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('keeps every legacy update readable with status, note, date and author, newest first (US2-1, US2-2, kept)', async () => {
    const { admin, session, item } = await setup();
    for (const [status, note, day] of [['IN_PROGRESS', 'Framing done on the east side', -3], ['IN_PROGRESS', 'Boards fixed', -2], ['NOT_STARTED', 'Paused for rework', -1]] as const) {
      await insertProgressUpdate({ itemId: item.id, status, note, actorId: admin.id, createdAt: indiaNoon(dayOffset(day)) });
    }
    const detail = await session.client.get(`/api/timeline-items/${item.id}`);
    expect(detail.body.status).toBe('NOT_STARTED');
    expect(detail.body.progress_updates.map((row: { note: string }) => row.note)).toEqual(['Paused for rework', 'Boards fixed', 'Framing done on the east side']);
    expect(detail.body.progress_updates[2]).toMatchObject({ status: 'IN_PROGRESS', created_by: { name: 'Asha Admin' } });
  });

  it('shows Done with the date of that update, and not Done after a later update (US2-3, US2-4, kept)', async () => {
    const { admin, session, item } = await setup();
    await insertProgressUpdate({ itemId: item.id, status: 'DONE', actorId: admin.id, createdAt: indiaNoon(dayOffset(-2)) });
    expect((await session.client.get(`/api/timeline-items/${item.id}`)).body).toMatchObject({ status: 'DONE', done_on: dayOffset(-2) });
    await insertProgressUpdate({ itemId: item.id, status: 'IN_PROGRESS', actorId: admin.id, createdAt: indiaNoon(dayOffset(-1)) });
    expect((await session.client.get(`/api/timeline-items/${item.id}`)).body).toMatchObject({ status: 'IN_PROGRESS', done_on: null });
  });

  it('refuses new legacy updates and has no edit or delete route (FR-017, T029)', async () => {
    const { admin, session, item } = await setup();
    const update = await insertProgressUpdate({ itemId: item.id, status: 'IN_PROGRESS', actorId: admin.id });
    const refused = await session.client.post(`/api/timeline-items/${item.id}/progress-updates`).send({ status: 'DONE' });
    expect(refused.status).toBe(410);
    expect(refused.body.code).toBe('LEGACY_TIMELINE_READ_ONLY');
    expect((await session.client.patch(`/api/progress-updates/${update.id}`).send({ status: 'DONE' })).status).toBe(404);
    expect((await session.client.delete(`/api/progress-updates/${update.id}`)).status).toBe(404);
    expect((await session.client.delete(`/api/timeline-items/${item.id}/progress-updates/${update.id}`)).status).toBe(404);
    expect(await prisma.timelineProgressUpdate.findMany()).toEqual([update]);
  });

  it('keeps an update attributed to its author after the author is revoked (Edge Cases, kept)', async () => {
    const { admin, session, item } = await setup();
    const office = await createUser({ email: 'office@example.com', role: 'OFFICE_TEAM', name: 'Omar Office', actorId: admin.id });
    await insertProgressUpdate({ itemId: item.id, status: 'IN_PROGRESS', note: 'Started', actorId: office.id });
    expect((await session.client.patch(`/api/staff/${office.id}`).send({ revoked: true })).status).toBe(200);
    const detail = await session.client.get(`/api/timeline-items/${item.id}`);
    expect(detail.body.progress_updates[0].created_by).toEqual({ id: office.id, name: 'Omar Office' });
  });

  it('refuses signed-out people (SC-007, kept)', async () => {
    const { item } = await setup();
    expect((await request(app).get(`/api/timeline-items/${item.id}`)).status).toBe(401);
    expect((await request(app).post(`/api/timeline-items/${item.id}/progress-updates`).send({ status: 'DONE' })).status).toBe(401);
  });
});
