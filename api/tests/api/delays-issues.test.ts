import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import {
  app,
  createCategory,
  createProject,
  createTimelineItem,
  createUser,
  createVendor,
  dayOffset,
  linkVendor,
  resetDatabase,
  signIn,
} from '../helpers';
import { prisma } from '../../src/db';

// VM-002 T025, T026 (FR-054 to FR-060): delays and coordination issues at project, milestone or task level. This file
// was updated first, as the task asks. Superseded and replaced (named in the pull request): attaching a new record to a
// legacy timeline item (timeline_item_id) and its "another project's item" and "archived item" refusals, and "keeps a
// delay readable after the deadline changes and the item is Done" (legacy items can no longer change). Their milestone
// and task equivalents are below; records already on legacy items stay readable on the milestone or task they became.

function textFor(path: string): Record<string, string> {
  return path === 'delays' ? { reason: 'Late' } : { description: 'Clash' };
}

async function setup() {
  const admin = await createUser({ email: 'admin@example.com', name: 'Asha Admin' });
  const session = await signIn('admin@example.com');
  const category = await createCategory(admin.id, 'Carpentry');
  const vendor = await createVendor(admin.id, { name: 'Sharma Interiors', phone: '9000000301', categoryId: category.id });
  const project = await createProject(admin.id, 'Mehta Residence');
  await linkVendor(admin.id, vendor.id, project.id);
  const milestone = (await session.client.post(`/api/projects/${project.id}/milestones`).send({ name: 'False ceiling' })).body;
  const task = (await session.client.post(`/api/projects/${project.id}/tasks`).send({ name: 'Gypsum boards', milestone_id: milestone.id })).body;
  return { admin, session, category, vendor, project, milestone, task };
}

async function board(session: Awaited<ReturnType<typeof signIn>>, projectId: string) {
  return (await session.client.get(`/api/projects/${projectId}/board`)).body;
}

describe('delays and coordination issues', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('records a delay at project, milestone and task level with author and time (US11-1 to US11-3, FR-054, FR-055)', async () => {
    const { session, project, milestone, task } = await setup();
    const onProject = await session.client.post(`/api/projects/${project.id}/delays`).send({ reason: 'Client away' });
    const onMilestone = await session.client.post(`/api/projects/${project.id}/delays`).send({ reason: 'Board delivery late', milestone_id: milestone.id });
    const onTask = await session.client.post(`/api/projects/${project.id}/delays`).send({ reason: 'Wrong board size', task_id: task.id });
    expect([onProject.status, onMilestone.status, onTask.status]).toEqual([201, 201, 201]);
    expect(onProject.body).toMatchObject({ level: 'PROJECT', milestone: null, task: null, reason: 'Client away', created_by: { name: 'Asha Admin' } });
    expect(onMilestone.body).toMatchObject({ level: 'MILESTONE', milestone: { id: milestone.id, name: 'False ceiling' }, task: null });
    expect(onTask.body).toMatchObject({ level: 'TASK', task: { id: task.id, name: 'Gypsum boards' }, milestone: { id: milestone.id } });
    expect(onTask.body.created_at).toBeTruthy();
    expect((await board(session, project.id)).delays.map((row: { id: string }) => row.id)).toEqual([onTask.body.id, onMilestone.body.id, onProject.body.id]);
  });

  it('needs no category, day count or revised date (FR-055)', async () => {
    const { session, project } = await setup();
    for (const extra of [{ category: 'Material' }, { days: 3 }, { revised_date: dayOffset(4) }]) {
      expect((await session.client.post(`/api/projects/${project.id}/delays`).send({ reason: 'Rain', ...extra })).status).toBe(400);
    }
  });

  it('records a coordination issue at each level naming linked vendors, without touching the vendor record (US12-1 to US12-3, FR-058, FR-060)', async () => {
    const { admin, session, vendor, project, milestone, task } = await setup();
    await prisma.vendorNote.create({ data: { vendorId: vendor.id, noteType: 'COORDINATION', body: 'Prefers mornings', createdById: admin.id, updatedById: admin.id } });
    const vendorBefore = await prisma.vendor.findUniqueOrThrow({ where: { id: vendor.id }, include: { notes: true, ratings: true } });

    const saved = await session.client.post(`/api/projects/${project.id}/coordination-issues`).send({
      description: 'Electrician and carpenter both need the ceiling on Monday',
      milestone_id: milestone.id,
      vendor_ids: [vendor.id, vendor.id],
    });
    expect(saved.status).toBe(201);
    expect(saved.body).toMatchObject({ level: 'MILESTONE', vendors: [{ id: vendor.id, name: 'Sharma Interiors', archived: false }] });
    expect(await prisma.coordinationIssueVendor.count()).toBe(1);
    expect((await session.client.post(`/api/projects/${project.id}/coordination-issues`).send({ description: 'Site access', task_id: task.id })).body.level).toBe('TASK');
    const general = await session.client.post(`/api/projects/${project.id}/coordination-issues`).send({ description: 'Lift booking' });
    expect(general.body).toMatchObject({ level: 'PROJECT', vendors: [] });
    expect(await prisma.vendor.findUniqueOrThrow({ where: { id: vendor.id }, include: { notes: true, ratings: true } })).toEqual(vendorBefore);
  });

  it('requires the text and refuses an unlinked vendor, both targets, another project\'s milestone or task, and a legacy item', async () => {
    const { admin, session, category, project, milestone, task } = await setup();
    expect((await session.client.post(`/api/projects/${project.id}/delays`).send({ reason: '   ' })).body.fields).toHaveProperty('reason');
    expect((await session.client.post(`/api/projects/${project.id}/coordination-issues`).send({})).body.fields).toHaveProperty('description');

    const unlinked = await createVendor(admin.id, { name: 'Elsewhere', phone: '9000000302', categoryId: category.id });
    const notLinked = await session.client.post(`/api/projects/${project.id}/coordination-issues`).send({ description: 'Clash', vendor_ids: [unlinked.id] });
    expect(notLinked.status).toBe(409);
    expect(notLinked.body).toMatchObject({ code: 'VENDOR_NOT_LINKED', vendor_ids: [unlinked.id] });

    const other = await createProject(admin.id, 'Studio');
    const foreignMilestone = (await session.client.post(`/api/projects/${other.id}/milestones`).send({ name: 'Doors' })).body;
    const foreignTask = (await session.client.post(`/api/projects/${other.id}/tasks`).send({ name: 'Hinges' })).body;
    const legacy = await createTimelineItem(admin.id, { projectId: project.id, name: 'Old', deadline: dayOffset(3) });
    for (const path of ['delays', 'coordination-issues']) {
      const both = await session.client.post(`/api/projects/${project.id}/${path}`).send({ ...textFor(path), milestone_id: milestone.id, task_id: task.id });
      expect(both.status).toBe(400);
      expect((await session.client.post(`/api/projects/${project.id}/${path}`).send({ ...textFor(path), milestone_id: foreignMilestone.id })).body.code).toBe('MILESTONE_NOT_ON_PROJECT');
      expect((await session.client.post(`/api/projects/${project.id}/${path}`).send({ ...textFor(path), task_id: foreignTask.id })).body.code).toBe('TASK_NOT_ON_PROJECT');
      expect((await session.client.post(`/api/projects/${project.id}/${path}`).send({ ...textFor(path), timeline_item_id: legacy.id })).status).toBe(400);
    }
    expect(await prisma.delay.count()).toBe(0);
    expect(await prisma.coordinationIssue.count()).toBe(0);
  });

  it('accepts an archived vendor that is still linked (US4-8, kept)', async () => {
    const { admin, session, category, project } = await setup();
    const retired = await createVendor(admin.id, { name: 'Retired Works', phone: '9000000303', categoryId: category.id });
    await linkVendor(admin.id, retired.id, project.id);
    await prisma.vendor.update({ where: { id: retired.id }, data: { archived: true } });
    const saved = await session.client.post(`/api/projects/${project.id}/coordination-issues`).send({ description: 'Old snag list', vendor_ids: [retired.id] });
    expect(saved.status).toBe(201);
    expect(saved.body.vendors).toEqual([{ id: retired.id, name: 'Retired Works', archived: true }]);
  });

  it('refuses records on an archived milestone, task or project (FR-009, FR-010, FR-061)', async () => {
    const { session, project, milestone, task } = await setup();
    const standalone = (await session.client.post(`/api/projects/${project.id}/tasks`).send({ name: 'Cleaning' })).body;
    await session.client.post(`/api/tasks/${standalone.id}/archive`);
    await session.client.post(`/api/milestones/${milestone.id}/archive`);
    for (const path of ['delays', 'coordination-issues']) {
      expect((await session.client.post(`/api/projects/${project.id}/${path}`).send({ ...textFor(path), milestone_id: milestone.id })).body.code).toBe('MILESTONE_ARCHIVED');
      expect((await session.client.post(`/api/projects/${project.id}/${path}`).send({ ...textFor(path), task_id: task.id })).body.code).toBe('MILESTONE_ARCHIVED');
      expect((await session.client.post(`/api/projects/${project.id}/${path}`).send({ ...textFor(path), task_id: standalone.id })).body.code).toBe('TASK_ARCHIVED');
    }
    await session.client.post(`/api/projects/${project.id}/archive`);
    for (const path of ['delays', 'coordination-issues']) {
      const attempt = await session.client.post(`/api/projects/${project.id}/${path}`).send(textFor(path));
      expect(attempt.status).toBe(409);
      expect(attempt.body.code).toBe('PROJECT_ARCHIVED');
    }
  });

  it('shows records made on a legacy item on the task or milestone it became, without rewriting them (research R-04)', async () => {
    const { admin, session, project } = await setup();
    const activity = await createTimelineItem(admin.id, { projectId: project.id, name: 'Wiring', deadline: dayOffset(3) });
    const unconverted = await createTimelineItem(admin.id, { projectId: project.id, name: 'Shelved', deadline: dayOffset(3), archived: true });
    const stamp = { createdById: admin.id, updatedById: admin.id };
    const converted = await prisma.task.create({ data: { projectId: project.id, name: 'Wiring', legacyTimelineItemId: activity.id, ...stamp } });
    const delay = await prisma.delay.create({ data: { projectId: project.id, timelineItemId: activity.id, reason: 'Conduit late', ...stamp } });
    const old = await prisma.delay.create({ data: { projectId: project.id, timelineItemId: unconverted.id, reason: 'Paused', ...stamp } });

    const rows = (await board(session, project.id)).delays;
    expect(rows.find((row: { id: string }) => row.id === delay.id)).toMatchObject({ level: 'TASK', task: { id: converted.id, name: 'Wiring' }, earlier_record: { id: activity.id, name: 'Wiring' } });
    expect(rows.find((row: { id: string }) => row.id === old.id)).toMatchObject({ level: 'PROJECT', earlier_record: { id: unconverted.id, name: 'Shelved' } });
    expect(await prisma.delay.findUniqueOrThrow({ where: { id: delay.id } })).toEqual(delay);
  });

  it('keeps the vendor name on an issue after the vendor is unlinked (Edge Cases, kept)', async () => {
    const { session, vendor, project } = await setup();
    const issue = await session.client.post(`/api/projects/${project.id}/coordination-issues`).send({ description: 'Clash', vendor_ids: [vendor.id] });
    const link = await prisma.vendorProjectLink.findFirstOrThrow({ where: { vendorId: vendor.id, projectId: project.id } });
    expect((await session.client.delete(`/api/links/${link.id}`)).status).toBe(200);
    expect((await board(session, project.id)).coordination_issues[0]).toMatchObject({ id: issue.body.id, vendors: [{ id: vendor.id, name: 'Sharma Interiors' }] });
  });

  it('has no route to edit, delete, close, or resolve a delay or issue (FR-056, FR-059, kept)', async () => {
    const { session, project } = await setup();
    const delay = await session.client.post(`/api/projects/${project.id}/delays`).send({ reason: 'Rain' });
    const issue = await session.client.post(`/api/projects/${project.id}/coordination-issues`).send({ description: 'Clash' });
    for (const path of [`/api/delays/${delay.body.id}`, `/api/coordination-issues/${issue.body.id}`]) {
      expect((await session.client.patch(path).send({ reason: 'x', description: 'x' })).status).toBe(404);
      expect((await session.client.delete(path)).status).toBe(404);
      expect((await session.client.post(`${path}/close`)).status).toBe(404);
      expect((await session.client.post(`${path}/resolve`)).status).toBe(404);
    }
    expect(await prisma.delay.count()).toBe(1);
    expect(await prisma.coordinationIssue.count()).toBe(1);
  });

  it('lets the Accountant record both and refuses signed-out or revoked people (spec section 4, SC-007, kept)', async () => {
    const { admin, session, project } = await setup();
    await createUser({ email: 'accountant@example.com', role: 'ACCOUNTANT', actorId: admin.id });
    const accountant = await signIn('accountant@example.com');
    expect((await accountant.client.post(`/api/projects/${project.id}/delays`).send({ reason: 'Rain' })).status).toBe(201);
    expect((await accountant.client.post(`/api/projects/${project.id}/coordination-issues`).send({ description: 'Clash' })).status).toBe(201);

    const office = await createUser({ email: 'office@example.com', role: 'OFFICE_TEAM', actorId: admin.id });
    const officeSession = await signIn('office@example.com');
    await session.client.patch(`/api/staff/${office.id}`).send({ revoked: true });
    for (const path of [`/api/projects/${project.id}/delays`, `/api/projects/${project.id}/coordination-issues`]) {
      expect((await request(app).post(path).send({ reason: 'x', description: 'x' })).status).toBe(401);
      expect((await officeSession.client.post(path).send({ reason: 'x', description: 'x' })).status).toBe(401);
    }
    expect(await prisma.delay.count()).toBe(1);
    expect(await prisma.coordinationIssue.count()).toBe(1);
  });
});
