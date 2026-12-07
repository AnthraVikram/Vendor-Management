import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import { documentRetention } from '../../src/lib/retention';
import { createUser, dayOffset, resetDatabase, signIn } from '../helpers';

// VM-003 T007 (US4 scenarios 1 to 3, FR-025, SC-007): the retention start follows the completion date the project
// read already gives (VM-001-FR-055) through completion, reopening and completing again.
type Session = Awaited<ReturnType<typeof signIn>>;

async function startOf(session: Session, projectId: string) {
  const { completed_on: completedOn } = (await session.client.get(`/api/projects/${projectId}`)).body as { completed_on: string | null };
  return documentRetention({ parent: 'PROJECT', completedOn });
}

describe('ordinary project-document retention start (VM-003 US4, FR-025, SC-007)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('starts on completion, stops on reopening and restarts on the new completion date', async () => {
    await createUser({ email: 'admin@example.com' });
    const session = await signIn('admin@example.com');
    const project = (await session.client.post('/api/projects').send({ name: 'Lake House', status: 'ACTIVE' })).body;
    expect(await startOf(session, project.id)).toMatchObject({ start: null });

    await session.client.patch(`/api/projects/${project.id}`).send({ name: 'Lake House', status: 'COMPLETED' });
    const completion = await prisma.historyEntry.findFirstOrThrow({ where: { projectId: project.id, action: 'EDITED' }, orderBy: { createdAt: 'desc' } });
    await prisma.historyEntry.update({ where: { id: completion.id }, data: { createdAt: new Date(`${dayOffset(-20)}T06:00:00.000Z`) } });
    expect(await startOf(session, project.id)).toEqual({ rule: 'ORDINARY_PROJECT', start: dayOffset(-20), minimumYears: 3 });

    await session.client.patch(`/api/projects/${project.id}`).send({ name: 'Lake House', status: 'ACTIVE' });
    expect(await startOf(session, project.id)).toMatchObject({ start: null });

    await session.client.patch(`/api/projects/${project.id}`).send({ name: 'Lake House', status: 'COMPLETED' });
    expect(await startOf(session, project.id)).toMatchObject({ start: dayOffset(0) });
  });

  it('uses the creation date of a project created as Completed, and has not started when the date is unknown', async () => {
    const admin = await createUser({ email: 'admin@example.com' });
    const session = await signIn('admin@example.com');
    const bornDone = (await session.client.post('/api/projects').send({ name: 'Born Done', status: 'COMPLETED' })).body;
    expect(await startOf(session, bornDone.id)).toMatchObject({ start: dayOffset(0) });

    const beforeHistory = await prisma.project.create({ data: { name: 'Old Flat', status: 'COMPLETED', createdById: admin.id, updatedById: admin.id } });
    expect(await startOf(session, beforeHistory.id)).toMatchObject({ start: null });
  });
});
