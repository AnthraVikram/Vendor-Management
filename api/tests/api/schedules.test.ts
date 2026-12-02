import { beforeEach, describe, expect, it } from 'vitest';
import { createCategory, createMilestone, createProject, createUser, createVendor, resetDatabase, signIn } from '../helpers';
import { prisma } from '../../src/db';

// VM-002 T022 updated this file first: every schedule is for a milestone of its project (FR-039, FR-041), so the
// existing cases name one; their assertions are unchanged. The milestone-level cases follow them.

describe('schedules', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('covers user story 5 scenarios 1 through 6', async () => {
    const admin = await createUser({ email: 'admin@example.com' });
    const session = await signIn('admin@example.com');
    const category = await createCategory(admin.id, 'Carpentry');
    const vendor = await createVendor(admin.id, { name: 'Mehta', phone: '9000000031', categoryId: category.id, availability: 'UNAVAILABLE' });
    const other = await createVendor(admin.id, { name: 'Rao', phone: '9000000032', categoryId: category.id });
    const first = await createProject(admin.id, 'Lake House');
    const second = await createProject(admin.id, 'Studio');
    await session.client.post(`/api/projects/${first.id}/links`).send({ vendor_id: vendor.id });
    await session.client.post(`/api/projects/${second.id}/links`).send({ vendor_id: vendor.id });
    await session.client.post(`/api/projects/${first.id}/links`).send({ vendor_id: other.id });
    const onFirst = (await createMilestone(admin.id, first.id)).id;
    const onSecond = (await createMilestone(admin.id, second.id)).id;

    const saved = await session.client.post(`/api/projects/${first.id}/schedules`).send({
      vendor_id: vendor.id,
      milestone_id: onFirst,
      task: 'Floor tiling',
      work_date: '2026-11-02',
      start_time: '09:00',
      end_time: '12:00',
      required_team_size: 4,
    });
    expect(saved.status).toBe(201);
    expect((await prisma.vendor.findUnique({ where: { id: vendor.id } }))?.name).toBe('Mehta');

    const overlap = await session.client.post(`/api/projects/${second.id}/schedules`).send({
      vendor_id: vendor.id,
      milestone_id: onSecond,
      task: 'Skirting',
      work_date: '2026-11-02',
      start_time: '11:00',
      end_time: '13:00',
      required_team_size: 2,
    });
    expect(overlap.status).toBe(201);
    expect(overlap.body.conflicts[0].id).toBe(saved.body.id);

    const otherVendor = await session.client.post(`/api/projects/${first.id}/schedules`).send({
      vendor_id: other.id,
      milestone_id: onFirst,
      task: 'Wiring',
      work_date: '2026-11-02',
      start_time: '09:00',
      end_time: '12:00',
      required_team_size: 2,
    });
    expect(otherVendor.body.conflicts).toEqual([]);

    const unavailable = await session.client.post(`/api/projects/${first.id}/schedules`).send({
      vendor_id: vendor.id,
      milestone_id: onFirst,
      task: 'Polish',
      work_date: '2026-11-03',
      start_time: '09:00',
      end_time: '10:00',
      required_team_size: 1,
    });
    expect(unavailable.status).toBe(201);

    const invalid = await session.client.post(`/api/projects/${first.id}/schedules`).send({
      vendor_id: vendor.id,
      milestone_id: onFirst,
      task: '',
      work_date: '2026-11-03',
      start_time: '12:00',
      end_time: '09:00',
      required_team_size: 0,
    });
    expect(invalid.status).toBe(400);

    const stranger = await createVendor(admin.id, { name: 'Unlinked', phone: '9000000033', categoryId: category.id });
    expect((await session.client.post(`/api/projects/${first.id}/schedules`).send({
      vendor_id: stranger.id,
      milestone_id: onFirst,
      task: 'Extra',
      work_date: '2026-11-06',
      start_time: '09:00',
      end_time: '10:00',
      required_team_size: 1,
    })).status).toBe(409);
  });

  it('treats back-to-back bookings as no conflict and refuses each invalid input separately', async () => {
    const admin = await createUser({ email: 'admin@example.com' });
    const session = await signIn('admin@example.com');
    const category = await createCategory(admin.id, 'Carpentry');
    const vendor = await createVendor(admin.id, { name: 'Mehta', phone: '9000000071', categoryId: category.id });
    const project = await createProject(admin.id, 'Lake House');
    await session.client.post(`/api/projects/${project.id}/links`).send({ vendor_id: vendor.id });
    const milestone = await createMilestone(admin.id, project.id);
    const base = { vendor_id: vendor.id, milestone_id: milestone.id, task: 'Tiling', work_date: '2026-11-02', start_time: '09:00', end_time: '12:00', required_team_size: 2 };

    const first = await session.client.post(`/api/projects/${project.id}/schedules`).send(base);
    const second = await session.client.post(`/api/projects/${project.id}/schedules`).send({ ...base, start_time: '12:00', end_time: '14:00' });
    expect(first.body.conflicts).toEqual([]);
    expect(second.body.conflicts).toEqual([]);

    const invalid: Record<string, unknown>[] = [
      { ...base, task: '' },
      { ...base, work_date: undefined },
      { ...base, end_time: '09:00' },
      { ...base, end_time: '08:00' },
      { ...base, required_team_size: undefined },
      { ...base, required_team_size: 0 },
      { ...base, required_team_size: -1 },
      { ...base, required_team_size: 1.5 },
      { ...base, milestone_id: undefined },
    ];
    for (const body of invalid) {
      expect((await session.client.post(`/api/projects/${project.id}/schedules`).send(body)).status).toBe(400);
    }
    const view = (await session.client.get(`/api/projects/${project.id}`)).body;
    expect(view.schedules.map((row: { id: string }) => row.id).sort()).toEqual([first.body.id, second.body.id].sort());

    await session.client.post(`/api/schedules/${first.body.id}/archive`);
    expect((await session.client.get(`/api/projects/${project.id}`)).body.schedules.map((row: { id: string }) => row.id)).toEqual([second.body.id]);
  });

  it('refuses a schedule while the vendor or the project is archived', async () => {
    const admin = await createUser({ email: 'admin@example.com' });
    const session = await signIn('admin@example.com');
    const category = await createCategory(admin.id, 'Carpentry');
    const vendor = await createVendor(admin.id, { name: 'Mehta', phone: '9000000081', categoryId: category.id });
    const project = await createProject(admin.id, 'Lake House');
    await session.client.post(`/api/projects/${project.id}/links`).send({ vendor_id: vendor.id });
    const milestone = await createMilestone(admin.id, project.id);
    const body = { vendor_id: vendor.id, milestone_id: milestone.id, task: 'Tiling', work_date: '2026-11-02', start_time: '09:00', end_time: '10:00', required_team_size: 1 };

    await session.client.post(`/api/vendors/${vendor.id}/archive`);
    const vendorArchived = await session.client.post(`/api/projects/${project.id}/schedules`).send(body);
    expect(vendorArchived.status).toBe(409);
    expect(vendorArchived.body.code).toBe('ARCHIVED');
    await session.client.post(`/api/vendors/${vendor.id}/restore`);

    await session.client.post(`/api/projects/${project.id}/archive`);
    const projectArchived = await session.client.post(`/api/projects/${project.id}/schedules`).send(body);
    expect(projectArchived.status).toBe(409);
    expect(projectArchived.body.code).toBe('ARCHIVED');
  });
});

// VM-002 T022 (US-09; FR-039 to FR-045).
describe('milestone schedules', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  async function setup() {
    const admin = await createUser({ email: 'admin@example.com', name: 'Asha Admin' });
    const session = await signIn('admin@example.com');
    const category = await createCategory(admin.id, 'Electrical');
    const vendor = await createVendor(admin.id, { name: 'Sri Electricals', phone: '9000000091', categoryId: category.id });
    const other = await createVendor(admin.id, { name: 'AquaFix Plumbing', phone: '9000000092', categoryId: category.id });
    const project = await createProject(admin.id, 'Lake House');
    await session.client.post(`/api/projects/${project.id}/links`).send({ vendor_id: vendor.id });
    await session.client.post(`/api/projects/${project.id}/links`).send({ vendor_id: other.id });
    const milestone = (await session.client.post(`/api/projects/${project.id}/milestones`).send({ name: 'Electrical, plumbing' })).body;
    const base = { vendor_id: vendor.id, milestone_id: milestone.id, task: 'Wall chasing', work_date: '2026-12-05', start_time: '09:00', end_time: '13:00', required_team_size: 3 };
    return { admin, session, vendor, other, project, milestone, base };
  }

  it('schedules each vendor of a milestone separately and shows the milestone on the schedule (US9-1, US9-2, FR-040, FR-041)', async () => {
    const { session, vendor, other, project, milestone, base } = await setup();
    const one = await session.client.post(`/api/projects/${project.id}/schedules`).send(base);
    const two = await session.client.post(`/api/projects/${project.id}/schedules`).send({ ...base, vendor_id: other.id, task: 'Pipe laying' });
    expect([one.status, two.status]).toEqual([201, 201]);
    expect(one.body).toMatchObject({ vendor_id: vendor.id, milestone: { id: milestone.id, name: 'Electrical, plumbing' } });
    expect(two.body.conflicts).toEqual([]);
    const view = (await session.client.get(`/api/projects/${project.id}`)).body;
    expect(view.schedules.map((row: { milestone: { id: string } }) => row.milestone.id)).toEqual([milestone.id, milestone.id]);
  });

  it('refuses a milestone of another project or an archived milestone, also on edit (FR-039)', async () => {
    const { admin, session, project, milestone, base } = await setup();
    const foreign = await createMilestone(admin.id, (await createProject(admin.id, 'Studio')).id);
    expect((await session.client.post(`/api/projects/${project.id}/schedules`).send({ ...base, milestone_id: foreign.id })).body.code).toBe('MILESTONE_NOT_ON_PROJECT');
    const saved = await session.client.post(`/api/projects/${project.id}/schedules`).send(base);
    const { vendor_id: _vendor, ...edit } = base;
    expect((await session.client.patch(`/api/schedules/${saved.body.id}`).send({ ...edit, milestone_id: undefined })).status).toBe(400);
    await session.client.post(`/api/milestones/${milestone.id}/archive`);
    expect((await session.client.post(`/api/projects/${project.id}/schedules`).send(base)).body.code).toBe('MILESTONE_ARCHIVED');
    expect((await session.client.patch(`/api/schedules/${saved.body.id}`).send(edit)).body.code).toBe('MILESTONE_ARCHIVED');
  });

  it('keeps earlier schedule values traceable with actor and time (FR-045)', async () => {
    const { session, project, base } = await setup();
    const second = (await session.client.post(`/api/projects/${project.id}/milestones`).send({ name: 'Snags' })).body;
    const saved = await session.client.post(`/api/projects/${project.id}/schedules`).send(base);
    const { vendor_id: _vendor, ...edit } = base;
    const changed = await session.client.patch(`/api/schedules/${saved.body.id}`).send({ ...edit, milestone_id: second.id, end_time: '14:00', required_team_size: 4 });
    expect(changed.status).toBe(200);
    const entries = await prisma.historyEntry.findMany({ where: { projectId: project.id, details: { path: ['schedule', 'id'], equals: saved.body.id } }, orderBy: { createdAt: 'asc' } });
    expect(entries.map((entry) => entry.action)).toEqual(['CREATED', 'EDITED']);
    expect(entries[0].details).toMatchObject({ vendor: { name: 'Sri Electricals' }, milestone: 'Electrical, plumbing', end_time: '13:00', required_team_size: 3 });
    expect(entries[1].changes).toEqual({
      milestone: { from: 'Electrical, plumbing', to: 'Snags' },
      end_time: { from: '13:00', to: '14:00' },
      required_team_size: { from: 3, to: 4 },
    });
    expect(entries.every((entry) => entry.createdById && entry.createdAt)).toBe(true);
  });

  it('never changes a task status (FR-044) and keeps a legacy schedule without a milestone readable (16.1 item 6)', async () => {
    const { admin, session, vendor, project, milestone, base } = await setup();
    const task = (await session.client.post(`/api/projects/${project.id}/tasks`).send({ name: 'Concealed wiring', milestone_id: milestone.id })).body;
    await session.client.post(`/api/projects/${project.id}/schedules`).send(base);
    expect((await prisma.task.findUniqueOrThrow({ where: { id: task.id } })).status).toBe('NOT_STARTED');
    expect(await prisma.taskStatusChange.count()).toBe(0);

    const legacy = await prisma.workSchedule.create({
      data: { vendorId: vendor.id, projectId: project.id, task: 'Old booking', workDate: new Date('2026-10-01T00:00:00Z'), startTime: '09:00', endTime: '10:00', requiredTeamSize: 1, createdById: admin.id, updatedById: admin.id },
    });
    const shown = await session.client.get(`/api/schedules/${legacy.id}`);
    expect(shown.status).toBe(200);
    expect(shown.body).toMatchObject({ task: 'Old booking', milestone: null });
  });
});

// VM-002 T038 (FR-061): on an archived project, schedules, prices and costing sheets stay readable and refuse changes.
describe('archived project schedules', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('refuses price, costing-sheet and archive changes until the project is restored', async () => {
    const admin = await createUser({ email: 'admin@example.com' });
    const session = await signIn('admin@example.com');
    const category = await createCategory(admin.id, 'Carpentry');
    const vendor = await createVendor(admin.id, { name: 'Mehta', phone: '9000000095', categoryId: category.id });
    const project = await createProject(admin.id, 'Lake House');
    await session.client.post(`/api/projects/${project.id}/links`).send({ vendor_id: vendor.id });
    const milestone = await createMilestone(admin.id, project.id);
    const priced = (await session.client.post(`/api/projects/${project.id}/schedules`).send({ vendor_id: vendor.id, milestone_id: milestone.id, task: 'Doors', work_date: '2026-11-02', start_time: '09:00', end_time: '10:00', required_team_size: 1 })).body;
    const sheet = (await session.client.post(`/api/projects/${project.id}/schedules`).send({ vendor_id: vendor.id, milestone_id: milestone.id, task: 'Measure', work_date: '2026-11-03', start_time: '09:00', end_time: '10:00', required_team_size: 1 })).body;
    await session.client.put(`/api/schedules/${priced.id}/price`).send({ amount: '1000.00' });
    await session.client.post(`/api/schedules/${sheet.id}/costing-sheet`).attach('file', Buffer.from('%PDF-1.1\n%%EOF'), 'sheet.pdf');
    await session.client.post(`/api/projects/${project.id}/archive`);
    const before = { prices: await prisma.taskPriceEntry.count(), files: await prisma.costingSheetFile.findMany({ orderBy: { id: 'asc' } }), schedules: await prisma.workSchedule.findMany({ orderBy: { id: 'asc' } }) };

    for (const attempt of [
      () => session.client.put(`/api/schedules/${priced.id}/price`).send({ amount: '2000.00' }),
      () => session.client.post(`/api/schedules/${priced.id}/price/clear`),
      () => session.client.post(`/api/schedules/${sheet.id}/costing-sheet/clear`),
      () => session.client.post(`/api/schedules/${sheet.id}/costing-sheet`).attach('file', Buffer.from('%PDF-1.4\n%%EOF'), 'next.pdf'),
      () => session.client.post(`/api/schedules/${priced.id}/archive`),
    ]) {
      const refused = await attempt();
      expect(refused.status).toBe(409);
      expect(refused.body.code).toBe('PROJECT_ARCHIVED');
    }
    expect({ prices: await prisma.taskPriceEntry.count(), files: await prisma.costingSheetFile.findMany({ orderBy: { id: 'asc' } }), schedules: await prisma.workSchedule.findMany({ orderBy: { id: 'asc' } }) }).toEqual(before);
    expect((await session.client.get(`/api/schedules/${priced.id}`)).body.current_price.amount).toBe('1000.00');

    // Required cleanup still works: removing the vendor archives its schedules on the archived project (FR-061).
    const link = await prisma.vendorProjectLink.findFirstOrThrow({ where: { vendorId: vendor.id, projectId: project.id } });
    expect((await session.client.delete(`/api/links/${link.id}`)).body.archived_schedule_ids.sort()).toEqual([priced.id, sheet.id].sort());
  });
});

// Feature 004: a vendor whose only assignment was removed cannot be scheduled (research.md §4).
describe('past assignments and schedules', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('refuses to schedule a vendor whose only assignment on the project was removed', async () => {
    const admin = await createUser({ email: 'admin@example.com' });
    const session = await signIn('admin@example.com');
    const category = await createCategory(admin.id, 'Carpentry');
    const vendor = await createVendor(admin.id, { name: 'Mehta', phone: '9000000041', categoryId: category.id });
    const project = await createProject(admin.id, 'Lake House');
    await session.client.post(`/api/projects/${project.id}/links`).send({ vendor_id: vendor.id });
    const milestone = await createMilestone(admin.id, project.id);
    await prisma.vendorProjectLink.updateMany({
      where: { vendorId: vendor.id, projectId: project.id },
      data: { removedAt: new Date(), removedById: admin.id },
    });

    const refused = await session.client.post(`/api/projects/${project.id}/schedules`).send({
      vendor_id: vendor.id,
      milestone_id: milestone.id,
      task: 'Floor tiling',
      work_date: '2026-11-02',
      start_time: '09:00',
      end_time: '12:00',
      required_team_size: 2,
    });
    expect(refused.status).toBe(409);
    expect(refused.body.code).toBe('NOT_LINKED');
  });
});
