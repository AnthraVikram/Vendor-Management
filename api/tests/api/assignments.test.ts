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
  resetDatabase,
  signIn,
} from '../helpers';
import { prisma } from '../../src/db';

// Feature 004: assignments (vendor-project links) seen from both sides.

async function setup() {
  const admin = await createUser({ email: 'admin@example.com', name: 'Asha Admin' });
  const session = await signIn('admin@example.com');
  const carpentry = await createCategory(admin.id, 'Carpentry');
  const tiling = await createCategory(admin.id, 'Tiling');
  return { admin, session, carpentry, tiling };
}

describe('assignments seen from both sides (US1)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('lists every project on the vendor profile with its details and a count (US1-1, US1-7)', async () => {
    const { admin, session, carpentry } = await setup();
    const vendor = await createVendor(admin.id, { name: 'Sharma Interiors', phone: '9000000201', categoryId: carpentry.id });
    const lake = await createProject(admin.id, 'Lake House', 'ACTIVE');
    const studio = await createProject(admin.id, 'Studio Fit-out', 'PLANNED');
    const villa = await createProject(admin.id, 'Hill Villa', 'COMPLETED');
    const old = await createProject(admin.id, 'Old Office', 'ACTIVE');
    await session.client.post(`/api/projects/${lake.id}/links`).send({ vendor_id: vendor.id, role_on_project: 'Lead carpenter', scope_of_work: 'Wardrobes', note: 'North wing' });
    await session.client.post(`/api/projects/${studio.id}/links`).send({ vendor_id: vendor.id, role_on_project: 'Joinery' });
    await session.client.post(`/api/projects/${villa.id}/links`).send({ vendor_id: vendor.id });
    await session.client.post(`/api/projects/${old.id}/links`).send({ vendor_id: vendor.id });
    await prisma.project.update({ where: { id: old.id }, data: { archived: true } });

    const profile = await session.client.get(`/api/vendors/${vendor.id}`);
    expect(profile.status).toBe(200);
    // Decision D1: archived projects are not counted; Completed projects are.
    expect(profile.body.project_count).toBe(3);
    expect(profile.body.links).toHaveLength(4);
    const lakeLink = profile.body.links.find((link: { project_id: string }) => link.project_id === lake.id);
    expect(lakeLink).toMatchObject({
      project_name: 'Lake House',
      project_status: 'ACTIVE',
      project_archived: false,
      role_on_project: 'Lead carpenter',
      scope_of_work: 'Wardrobes',
      note: 'North wing',
    });
    const oldLink = profile.body.links.find((link: { project_id: string }) => link.project_id === old.id);
    expect(oldLink.project_archived).toBe(true);
  });

  it('shows each vendor on the project with phone, contact person and categories (US1-3)', async () => {
    const { admin, session, carpentry, tiling } = await setup();
    const vendor = await createVendor(admin.id, { name: 'Sharma Interiors', phone: '9000000202', categoryId: carpentry.id });
    await prisma.vendorCategory.create({ data: { vendorId: vendor.id, categoryId: tiling.id, createdById: admin.id, updatedById: admin.id } });
    await prisma.vendor.update({ where: { id: vendor.id }, data: { contactPerson: 'Ravi Sharma' } });
    const plain = await createVendor(admin.id, { name: 'Rao Tiles', phone: '9000000203', categoryId: tiling.id });
    const project = await createProject(admin.id, 'Lake House');
    await session.client.post(`/api/projects/${project.id}/links`).send({ vendor_id: vendor.id, role_on_project: 'Lead' });
    await session.client.post(`/api/projects/${project.id}/links`).send({ vendor_id: plain.id });

    const view = await session.client.get(`/api/projects/${project.id}`);
    expect(view.status).toBe(200);
    const sharma = view.body.links.find((link: { vendor_id: string }) => link.vendor_id === vendor.id);
    expect(sharma).toMatchObject({ vendor_name: 'Sharma Interiors', vendor_phone: '9000000202', vendor_contact_person: 'Ravi Sharma', role_on_project: 'Lead' });
    expect(sharma.vendor_categories.map((row: { name: string }) => row.name).sort()).toEqual(['Carpentry', 'Tiling']);
    const rao = view.body.links.find((link: { vendor_id: string }) => link.vendor_id === plain.id);
    expect(rao.vendor_contact_person).toBeNull();
  });

  it('shows no projects and a count of 0 for an unassigned vendor (US1-5)', async () => {
    const { admin, session, carpentry } = await setup();
    const vendor = await createVendor(admin.id, { name: 'Idle Works', phone: '9000000204', categoryId: carpentry.id });
    const profile = await session.client.get(`/api/vendors/${vendor.id}`);
    expect(profile.body.links).toEqual([]);
    expect(profile.body.project_count).toBe(0);
  });

  it('keeps an archived vendor\'s assignments listed (US1-6, Feature 001 FR-015)', async () => {
    const { admin, session, carpentry } = await setup();
    const vendor = await createVendor(admin.id, { name: 'Gone Joinery', phone: '9000000205', categoryId: carpentry.id });
    const project = await createProject(admin.id, 'Lake House');
    await session.client.post(`/api/projects/${project.id}/links`).send({ vendor_id: vendor.id, role_on_project: 'Joinery' });
    await session.client.post(`/api/vendors/${vendor.id}/archive`);

    const profile = await session.client.get(`/api/vendors/${vendor.id}`);
    expect(profile.body.archived).toBe(true);
    expect(profile.body.links).toHaveLength(1);
    expect(profile.body.links[0]).toMatchObject({ project_name: 'Lake House', role_on_project: 'Joinery' });
  });

  it('reads vendor details from the vendor record, never a copy (US1-8)', async () => {
    const { admin, session, carpentry } = await setup();
    const vendor = await createVendor(admin.id, { name: 'Sharma Interiors', phone: '9000000206', categoryId: carpentry.id });
    const project = await createProject(admin.id, 'Lake House');
    await session.client.post(`/api/projects/${project.id}/links`).send({ vendor_id: vendor.id });

    const edited = await session.client.patch(`/api/vendors/${vendor.id}`).send({
      name: 'Sharma Interiors',
      phone: '9000000299',
      category_ids: [carpentry.id],
    });
    expect(edited.status).toBe(200);
    const view = await session.client.get(`/api/projects/${project.id}`);
    expect(view.body.links[0].vendor_phone).toBe('9000000299');
  });

  it('refuses a signed-out caller on both views (SC-008)', async () => {
    const { admin, carpentry } = await setup();
    const vendor = await createVendor(admin.id, { name: 'Sharma Interiors', phone: '9000000207', categoryId: carpentry.id });
    const project = await createProject(admin.id, 'Lake House');
    expect((await request(app).get(`/api/vendors/${vendor.id}`)).status).toBe(401);
    expect((await request(app).get(`/api/projects/${project.id}`)).status).toBe(401);
  });
});

describe('assignment status on milestones (VM-004 US3-6, FR-006, FR-007, FR-011)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  // VM-004 (SC-005): replaces the Feature 004 item-based cases ("gives the status in the spec table", "turns Delayed when
  // a deadline passes", "cannot be set", "never shows a removed assignment") with the milestone rules that supersede them.
  type Client = Awaited<ReturnType<typeof signIn>>['client'];
  type TaskState = 'NOT_STARTED' | 'IN_PROGRESS' | 'DONE';

  async function statusesOf(client: Client, vendorId: string, projectId: string) {
    const project = await client.get(`/api/projects/${projectId}`);
    const vendor = await client.get(`/api/vendors/${vendorId}`);
    const onProject = project.body.links.find((link: { vendor_id: string }) => link.vendor_id === vendorId);
    const onVendor = vendor.body.links.find((link: { project_id: string }) => link.project_id === projectId);
    return { project: onProject?.assignment_status, vendor: onVendor?.assignment_status, projectMilestones: onProject?.responsible_milestones, vendorMilestones: onVendor?.responsible_milestones };
  }

  let milestoneNumber = 0;
  // A milestone on the project with the given responsibility, target date (days from today) and task statuses.
  async function milestone(client: Client, projectId: string, opts: { vendors?: string[]; kind?: 'VENDORS' | 'FIRM_TEAM' | 'NONE'; due?: number | null; tasks?: TaskState[]; archived?: boolean }) {
    milestoneNumber += 1;
    const created = await client.post(`/api/projects/${projectId}/milestones`).send({ name: `Milestone ${milestoneNumber}`, target_date: opts.due === undefined || opts.due === null ? null : dayOffset(opts.due) });
    expect(created.status).toBe(201);
    const kind = opts.kind ?? (opts.vendors?.length ? 'VENDORS' : 'NONE');
    if (kind !== 'NONE') expect((await client.put(`/api/milestones/${created.body.id}/responsibility`).send({ kind, vendor_ids: opts.vendors ?? [] })).status).toBe(200);
    for (const [index, state] of (opts.tasks ?? []).entries()) {
      const task = await client.post(`/api/projects/${projectId}/tasks`).send({ name: `Task ${milestoneNumber}.${index}`, milestone_id: created.body.id });
      expect(task.status).toBe(201);
      if (state !== 'NOT_STARTED') expect((await client.post(`/api/tasks/${task.body.id}/status`).send({ status: state })).status).toBe(200);
    }
    if (opts.archived) expect((await client.post(`/api/milestones/${created.body.id}/archive`)).status).toBe(200);
    return created.body as { id: string; name: string };
  }

  it('gives one status per link from the vendor\'s milestones, the same on both pages (FR-011, US3-6)', async () => {
    const { admin, session, carpentry } = await setup();
    const main = await createProject(admin.id, 'Lake House', 'ACTIVE');
    const elsewhere = await createProject(admin.id, 'Studio Fit-out', 'ACTIVE');
    let phone = 9000000300;
    async function linked(name: string, projectId = main.id) {
      phone += 1;
      const vendor = await createVendor(admin.id, { name, phone: String(phone), categoryId: carpentry.id });
      expect((await session.client.post(`/api/projects/${projectId}/links`).send({ vendor_id: vendor.id })).status).toBe(201);
      return vendor;
    }
    const c = session.client;

    const none = await linked('No Milestones');
    const elsewhereOnly = await linked('Milestones Elsewhere');
    await c.post(`/api/projects/${elsewhere.id}/links`).send({ vendor_id: elsewhereOnly.id });
    await milestone(c, elsewhere.id, { vendors: [elsewhereOnly.id], due: 5, tasks: ['IN_PROGRESS'] });
    const onlyArchived = await linked('Only Archived');
    await milestone(c, main.id, { vendors: [onlyArchived.id], due: -3, tasks: ['NOT_STARTED'], archived: true });
    const emptyMilestone = await linked('Empty Milestone');
    await milestone(c, main.id, { vendors: [emptyMilestone.id], due: 10 });
    const notStarted = await linked('Not Started');
    await milestone(c, main.id, { vendors: [notStarted.id], due: 10, tasks: ['NOT_STARTED', 'NOT_STARTED'] });
    const inProgress = await linked('In Progress');
    await milestone(c, main.id, { vendors: [inProgress.id], due: 10, tasks: ['IN_PROGRESS', 'NOT_STARTED'] });
    const mixedDone = await linked('Completed And Not Started');
    await milestone(c, main.id, { vendors: [mixedDone.id], due: 10, tasks: ['DONE'] });
    await milestone(c, main.id, { vendors: [mixedDone.id], due: 12, tasks: ['NOT_STARTED'] });
    const overdue = await linked('Overdue');
    await milestone(c, main.id, { vendors: [overdue.id], due: -1, tasks: ['NOT_STARTED'] });
    await milestone(c, main.id, { vendors: [overdue.id], due: 10, tasks: ['DONE'] });
    const allDone = await linked('All Completed');
    await milestone(c, main.id, { vendors: [allDone.id], due: -5, tasks: ['DONE'] });
    await milestone(c, main.id, { vendors: [allDone.id], due: 3, tasks: ['DONE', 'DONE'] });
    const undated = await linked('Undated');
    await milestone(c, main.id, { vendors: [undated.id], due: null, tasks: ['NOT_STARTED'] });
    const shared = await linked('Shared A');
    const sharedOther = await linked('Shared B');
    await milestone(c, main.id, { vendors: [shared.id, sharedOther.id], due: -2, tasks: ['IN_PROGRESS'] });
    const archivedVendor = await linked('Archived Vendor');
    await milestone(c, main.id, { vendors: [archivedVendor.id], due: 9, tasks: ['IN_PROGRESS'] });
    // Firm team and unassigned milestones count toward no vendor, even when overdue (FR-011).
    await milestone(c, main.id, { kind: 'FIRM_TEAM', due: -4, tasks: ['NOT_STARTED'] });
    await milestone(c, main.id, { due: -4, tasks: ['NOT_STARTED'] });
    await c.post(`/api/vendors/${archivedVendor.id}/archive`);

    const expected: [{ id: string }, string, string][] = [
      [none, main.id, 'NO_MILESTONES'],
      [elsewhereOnly, main.id, 'NO_MILESTONES'],
      [elsewhereOnly, elsewhere.id, 'IN_PROGRESS'],
      [onlyArchived, main.id, 'NO_MILESTONES'],
      [emptyMilestone, main.id, 'NOT_STARTED'],
      [notStarted, main.id, 'NOT_STARTED'],
      [inProgress, main.id, 'IN_PROGRESS'],
      [mixedDone, main.id, 'IN_PROGRESS'],
      [overdue, main.id, 'DELAYED'],
      [allDone, main.id, 'COMPLETED'],
      [undated, main.id, 'NOT_STARTED'],
      [shared, main.id, 'DELAYED'],
      [sharedOther, main.id, 'DELAYED'],
      [archivedVendor, main.id, 'IN_PROGRESS'],
    ];
    for (const [vendor, projectId, status] of expected) {
      const seen = await statusesOf(c, vendor.id, projectId);
      expect({ project: seen.project, vendor: seen.vendor }, status).toEqual({ project: status, vendor: status });
      expect(seen.projectMilestones, status).toEqual(seen.vendorMilestones);
    }
  });

  it('lists the vendor\'s responsible milestones with VM-002 status, progress and overdue days (FR-006, FR-007, SC-004)', async () => {
    const { admin, session, carpentry } = await setup();
    const project = await createProject(admin.id, 'Lake House', 'ACTIVE');
    const vendor = await createVendor(admin.id, { name: 'Sri Electricals', phone: '9000000360', categoryId: carpentry.id });
    await session.client.post(`/api/projects/${project.id}/links`).send({ vendor_id: vendor.id });
    const late = await milestone(session.client, project.id, { vendors: [vendor.id], due: -12, tasks: ['DONE', 'DONE', 'DONE', 'NOT_STARTED', 'IN_PROGRESS'] });
    const later = await milestone(session.client, project.id, { vendors: [vendor.id], due: 20, tasks: ['NOT_STARTED'] });
    const { projectMilestones } = await statusesOf(session.client, vendor.id, project.id);
    expect(projectMilestones).toEqual([
      { id: late.id, name: late.name, target_date: dayOffset(-12), status: 'IN_PROGRESS', progress: { done: 3, total: 5, percent: 60 }, overdue_days: 12 },
      { id: later.id, name: later.name, target_date: dayOffset(20), status: 'NOT_STARTED', progress: { done: 0, total: 1, percent: 0 }, overdue_days: null },
    ]);
    // The same figures the board shows for those milestones (SC-004).
    const board = (await session.client.get(`/api/projects/${project.id}/board`)).body as { milestones: { id: string; status: string; progress: unknown; overdue_days: number | null }[] };
    for (const shown of projectMilestones as { id: string; status: string; progress: unknown; overdue_days: number | null }[]) {
      const onBoard = board.milestones.find((row) => row.id === shown.id)!;
      expect({ status: shown.status, progress: shown.progress, overdue_days: shown.overdue_days }).toEqual({ status: onBoard.status, progress: onBoard.progress, overdue_days: onBoard.overdue_days });
    }
  });

  it('turns Delayed when a milestone passes its target date and Completed when its tasks are done (US3-6)', async () => {
    const { admin, session, carpentry } = await setup();
    const project = await createProject(admin.id, 'Lake House');
    const vendor = await createVendor(admin.id, { name: 'Sharma Interiors', phone: '9000000350', categoryId: carpentry.id });
    await session.client.post(`/api/projects/${project.id}/links`).send({ vendor_id: vendor.id });
    const ms = await milestone(session.client, project.id, { vendors: [vendor.id], due: 5, tasks: ['IN_PROGRESS'] });
    expect((await statusesOf(session.client, vendor.id, project.id)).project).toBe('IN_PROGRESS');

    expect((await session.client.patch(`/api/milestones/${ms.id}`).send({ target_date: dayOffset(-1) })).status).toBe(200);
    expect(await statusesOf(session.client, vendor.id, project.id)).toMatchObject({ project: 'DELAYED', vendor: 'DELAYED' });

    const task = await prisma.task.findFirstOrThrow({ where: { milestoneId: ms.id } });
    expect((await session.client.post(`/api/tasks/${task.id}/status`).send({ status: 'DONE' })).status).toBe(200);
    expect((await statusesOf(session.client, vendor.id, project.id)).project).toBe('COMPLETED');
  });

  it('cannot be set by anyone and is never stored (FR-011)', async () => {
    const { admin, session, carpentry } = await setup();
    const project = await createProject(admin.id, 'Lake House');
    const vendor = await createVendor(admin.id, { name: 'Sharma Interiors', phone: '9000000351', categoryId: carpentry.id });
    const link = await session.client.post(`/api/projects/${project.id}/links`).send({ vendor_id: vendor.id, role_on_project: 'Lead' });
    const refused = await session.client.patch(`/api/links/${link.body.id}`).send({ assignment_status: 'COMPLETED' });
    expect(refused.status).toBe(400);
    const after = await prisma.vendorProjectLink.findUniqueOrThrow({ where: { id: link.body.id } });
    expect(after.roleOnProject).toBe('Lead');
    expect((await statusesOf(session.client, vendor.id, project.id)).project).toBe('NO_MILESTONES');
  });

  it('never shows a removed link as current, and removal clears the vendor\'s milestones (FR-003, FR-004)', async () => {
    const { admin, session, carpentry } = await setup();
    const project = await createProject(admin.id, 'Lake House');
    const vendor = await createVendor(admin.id, { name: 'Gone Tiles', phone: '9000000352', categoryId: carpentry.id });
    const link = await session.client.post(`/api/projects/${project.id}/links`).send({ vendor_id: vendor.id });
    await milestone(session.client, project.id, { vendors: [vendor.id], due: -2, tasks: ['NOT_STARTED'] });
    expect((await session.client.delete(`/api/links/${link.body.id}`)).status).toBe(200);

    const view = await session.client.get(`/api/projects/${project.id}`);
    expect(view.body.links).toEqual([]);
    const profile = await session.client.get(`/api/vendors/${vendor.id}`);
    expect(profile.body.links).toEqual([]);
    expect(profile.body.project_count).toBe(0);
    // Linking again restores no milestone responsibility (FR-004).
    await session.client.post(`/api/projects/${project.id}/links`).send({ vendor_id: vendor.id });
    expect(await statusesOf(session.client, vendor.id, project.id)).toMatchObject({ project: 'NO_MILESTONES', projectMilestones: [] });
  });
});

describe('past assignments (US4, FR-013)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  async function assigned(session: Awaited<ReturnType<typeof signIn>>, projectId: string, vendorId: string, body: Record<string, string> = {}) {
    const response = await session.client.post(`/api/projects/${projectId}/links`).send({ vendor_id: vendorId, ...body });
    expect(response.status).toBe(201);
    return response.body as { id: string };
  }

  it('keeps the row on removal and returns who removed it and when (US4-1, FR-013, FR-013c)', async () => {
    const { admin, session, carpentry } = await setup();
    const project = await createProject(admin.id, 'Lake House');
    const vendor = await createVendor(admin.id, { name: 'Sharma Interiors', phone: '9000000400', categoryId: carpentry.id });
    const link = await assigned(session, project.id, vendor.id, { role_on_project: 'Carpentry', scope_of_work: 'Wardrobes', note: 'North wing' });
    const item = await createTimelineItem(admin.id, { projectId: project.id, name: 'Wardrobes', deadline: dayOffset(5), responsibleVendorId: vendor.id });
    const itemBefore = await prisma.timelineItem.findUniqueOrThrow({ where: { id: item.id } });
    // VM-002 T021 supersedes the former assertion that removal cleared the legacy item (cleared_timeline_item_ids):
    // removal now ends the vendor's milestone responsibility and leaves legacy items unchanged (FR-007).
    const milestone = await session.client.post(`/api/projects/${project.id}/milestones`).send({ name: 'Wardrobes' });
    await session.client.put(`/api/milestones/${milestone.body.id}/responsibility`).send({ kind: 'VENDORS', vendor_ids: [vendor.id] });

    const removed = await session.client.delete(`/api/links/${link.id}`);
    expect(removed.status).toBe(200);
    expect(removed.body.removed_by).toEqual({ id: admin.id, name: 'Asha Admin' });
    expect(Number.isNaN(Date.parse(removed.body.removed_at))).toBe(false);
    expect(removed.body.cleared_milestone_ids).toEqual([milestone.body.id]);
    expect(await prisma.timelineItem.findUniqueOrThrow({ where: { id: item.id } })).toEqual(itemBefore);

    const row = await prisma.vendorProjectLink.findUniqueOrThrow({ where: { id: link.id } });
    expect(row.removedAt).not.toBeNull();
    expect(row.removedById).toBe(admin.id);
    expect(row).toMatchObject({ roleOnProject: 'Carpentry', scopeOfWork: 'Wardrobes', note: 'North wing' });
    expect(await prisma.vendor.findUnique({ where: { id: vendor.id } })).not.toBeNull();
  });

  it('lists the past assignment under Past vendors and Past projects, never as current (US4-3, US4-4, US4-5)', async () => {
    const { admin, session, carpentry } = await setup();
    const project = await createProject(admin.id, 'Lake House');
    const vendor = await createVendor(admin.id, { name: 'Sharma Interiors', phone: '9000000401', categoryId: carpentry.id });
    const link = await assigned(session, project.id, vendor.id, { role_on_project: 'Carpentry', scope_of_work: 'Wardrobes', note: 'North wing' });
    await session.client.delete(`/api/links/${link.id}`);

    const view = (await session.client.get(`/api/projects/${project.id}`)).body;
    expect(view.links).toEqual([]);
    expect(view.past_links).toHaveLength(1);
    expect(view.past_links[0]).toMatchObject({
      id: link.id, vendor_id: vendor.id, vendor_name: 'Sharma Interiors', vendor_archived: false,
      role_on_project: 'Carpentry', scope_of_work: 'Wardrobes', note: 'North wing',
      removed_by: { id: admin.id, name: 'Asha Admin' },
    });
    expect(view.past_links[0].removed_at).toEqual(expect.any(String));
    expect(view.past_links[0].assignment_status).toBeUndefined();

    const profile = (await session.client.get(`/api/vendors/${vendor.id}`)).body;
    expect(profile.links).toEqual([]);
    expect(profile.project_count).toBe(0);
    expect(profile.past_links).toHaveLength(1);
    expect(profile.past_links[0]).toMatchObject({
      id: link.id, project_id: project.id, project_name: 'Lake House', project_archived: false,
      role_on_project: 'Carpentry', scope_of_work: 'Wardrobes', note: 'North wing',
      removed_by: { id: admin.id, name: 'Asha Admin' },
    });
  });

  it('refuses to edit or remove a past assignment again (US4-6)', async () => {
    const { admin, session, carpentry } = await setup();
    const project = await createProject(admin.id, 'Lake House');
    const vendor = await createVendor(admin.id, { name: 'Sharma Interiors', phone: '9000000402', categoryId: carpentry.id });
    const link = await assigned(session, project.id, vendor.id, { role_on_project: 'Carpentry' });
    await session.client.delete(`/api/links/${link.id}`);
    const before = await prisma.vendorProjectLink.findUniqueOrThrow({ where: { id: link.id } });

    const edit = await session.client.patch(`/api/links/${link.id}`).send({ role_on_project: 'Lead' });
    expect(edit.status).toBe(409);
    expect(edit.body).toMatchObject({ code: 'ASSIGNMENT_REMOVED', message: 'This vendor was removed from the project. A past assignment cannot be changed.' });
    const again = await session.client.delete(`/api/links/${link.id}`);
    expect(again.status).toBe(409);
    expect(again.body).toMatchObject({ code: 'ALREADY_REMOVED', message: 'This vendor has already been removed from the project.' });
    expect(await prisma.vendorProjectLink.findUniqueOrThrow({ where: { id: link.id } })).toEqual(before);
  });

  it('creates a new current assignment when the vendor is assigned again, keeping every past one (US4-7, US4-8, FR-013b)', async () => {
    const { admin, session, carpentry } = await setup();
    const project = await createProject(admin.id, 'Lake House');
    const vendor = await createVendor(admin.id, { name: 'Sharma Interiors', phone: '9000000403', categoryId: carpentry.id });
    const first = await assigned(session, project.id, vendor.id, { role_on_project: 'First' });
    await session.client.delete(`/api/links/${first.id}`);
    const second = await assigned(session, project.id, vendor.id, { role_on_project: 'Second' });
    await session.client.delete(`/api/links/${second.id}`);
    const current = await assigned(session, project.id, vendor.id, { role_on_project: 'Current' });

    const view = (await session.client.get(`/api/projects/${project.id}`)).body;
    expect(view.links.map((link: { id: string }) => link.id)).toEqual([current.id]);
    expect(view.past_links.map((link: { id: string }) => link.id)).toEqual([second.id, first.id]);
    expect(view.past_links.map((link: { role_on_project: string }) => link.role_on_project)).toEqual(['Second', 'First']);
  });

  it('removes assignments on archived projects and archived vendors the same way (US4-9)', async () => {
    const { admin, session, carpentry } = await setup();
    const project = await createProject(admin.id, 'Lake House');
    const other = await createProject(admin.id, 'Studio Fit-out');
    const vendor = await createVendor(admin.id, { name: 'Sharma Interiors', phone: '9000000404', categoryId: carpentry.id });
    const onArchivedProject = await assigned(session, project.id, vendor.id);
    const ofArchivedVendor = await assigned(session, other.id, vendor.id);
    await session.client.post(`/api/projects/${project.id}/archive`);
    await session.client.post(`/api/vendors/${vendor.id}/archive`);

    expect((await session.client.delete(`/api/links/${onArchivedProject.id}`)).status).toBe(200);
    expect((await session.client.delete(`/api/links/${ofArchivedVendor.id}`)).status).toBe(200);
    const profile = (await session.client.get(`/api/vendors/${vendor.id}`)).body;
    expect(profile.links).toEqual([]);
    expect(profile.past_links.map((link: { project_archived: boolean }) => link.project_archived).sort()).toEqual([false, true]);
    const archivedView = (await session.client.get(`/api/projects/${project.id}`)).body;
    expect(archivedView.past_links[0]).toMatchObject({ vendor_id: vendor.id, vendor_archived: true });
  });

  it('serializes parallel removals and parallel assignments of the same pair', async () => {
    const { admin, session, carpentry } = await setup();
    const project = await createProject(admin.id, 'Lake House');
    const vendor = await createVendor(admin.id, { name: 'Sharma Interiors', phone: '9000000405', categoryId: carpentry.id });
    const link = await assigned(session, project.id, vendor.id);
    const removals = await Promise.all([session.client.delete(`/api/links/${link.id}`), session.client.delete(`/api/links/${link.id}`)]);
    expect(removals.map((response) => response.status).sort()).toEqual([200, 409]);

    const assignments = await Promise.all([
      session.client.post(`/api/projects/${project.id}/links`).send({ vendor_id: vendor.id }),
      session.client.post(`/api/projects/${project.id}/links`).send({ vendor_id: vendor.id }),
    ]);
    expect(assignments.map((response) => response.status).sort()).toEqual([201, 409]);
    expect(assignments.find((response) => response.status === 409)!.body.code).toBe('LINK_EXISTS');
    expect(await prisma.vendorProjectLink.count({ where: { vendorId: vendor.id, projectId: project.id, removedAt: null } })).toBe(1);
  });

  it('keeps both of two parallel edits and records both in each history (spec edge case)', async () => {
    const { admin, session, carpentry } = await setup();
    const project = await createProject(admin.id, 'Lake House');
    const vendor = await createVendor(admin.id, { name: 'Sharma Interiors', phone: '9000000406', categoryId: carpentry.id });
    const link = await assigned(session, project.id, vendor.id, { role_on_project: 'Old role', scope_of_work: 'Old scope' });
    const edits = await Promise.all([
      session.client.patch(`/api/links/${link.id}`).send({ role_on_project: 'New role' }),
      session.client.patch(`/api/links/${link.id}`).send({ scope_of_work: 'New scope' }),
    ]);
    expect(edits.map((response) => response.status)).toEqual([200, 200]);
    const row = await prisma.vendorProjectLink.findUniqueOrThrow({ where: { id: link.id } });
    expect(row).toMatchObject({ roleOnProject: 'New role', scopeOfWork: 'New scope' });
    for (const target of [{ vendorId: vendor.id }, { projectId: project.id }]) {
      const edited = await prisma.historyEntry.findMany({ where: { ...target, action: 'ASSIGNMENT_EDITED' }, orderBy: { createdAt: 'asc' } });
      expect(edited).toHaveLength(2);
      expect(edited.map((entry) => Object.keys(entry.changes as object)).sort()).toEqual([['role_on_project'], ['scope_of_work']]);
    }
  });

  it('lets every role assign, edit and remove (FR-036, FR-037)', async () => {
    const { admin, carpentry } = await setup();
    await createUser({ email: 'office@example.com', role: 'OFFICE_TEAM', actorId: admin.id });
    await createUser({ email: 'accountant@example.com', role: 'ACCOUNTANT', actorId: admin.id });
    let phone = 9000000410;
    for (const email of ['admin@example.com', 'office@example.com', 'accountant@example.com']) {
      const session = await signIn(email);
      phone += 1;
      const vendor = await createVendor(admin.id, { name: `Vendor ${phone}`, phone: String(phone), categoryId: carpentry.id });
      const project = await createProject(admin.id, `Project ${phone}`);
      const link = await assigned(session, project.id, vendor.id);
      expect((await session.client.patch(`/api/links/${link.id}`).send({ note: 'Checked' })).status, email).toBe(200);
      expect((await session.client.delete(`/api/links/${link.id}`)).status, email).toBe(200);
    }
  });

  it('refuses signed-out callers on assign, edit and remove, changing nothing (SC-008)', async () => {
    const { admin, session, carpentry } = await setup();
    const project = await createProject(admin.id, 'Lake House');
    const vendor = await createVendor(admin.id, { name: 'Sharma Interiors', phone: '9000000420', categoryId: carpentry.id });
    const other = await createVendor(admin.id, { name: 'Other Works', phone: '9000000421', categoryId: carpentry.id });
    const link = await assigned(session, project.id, vendor.id, { role_on_project: 'Lead' });
    const before = await prisma.vendorProjectLink.findMany({ orderBy: { id: 'asc' } });

    expect((await request(app).post(`/api/projects/${project.id}/links`).send({ vendor_id: other.id })).status).toBe(401);
    expect((await request(app).patch(`/api/links/${link.id}`).send({ role_on_project: 'X' })).status).toBe(401);
    expect((await request(app).delete(`/api/links/${link.id}`)).status).toBe(401);
    expect(await prisma.vendorProjectLink.findMany({ orderBy: { id: 'asc' } })).toEqual(before);
  });
});
