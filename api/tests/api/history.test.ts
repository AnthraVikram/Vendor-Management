import request from 'supertest';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import {
  app,
  approveRevision,
  createCategory,
  createProject,
  createPurchaseOrder,
  createQuotation,
  createUser,
  createVendor,
  dayOffset,
  resetDatabase,
  resetFileStorage,
  signIn,
} from '../helpers';
import { csvBuffer, pdfBuffer, TEMPLATE_HEADINGS, vendorRow } from '../fixtures/files';
import { historyAuthor, recordEmergencyHistory, recordHistory } from '../../src/lib/history';

type Session = Awaited<ReturnType<typeof signIn>>;
type Entry = { action: string; changes: Record<string, { from: unknown; to: unknown }>; details: Record<string, unknown>; created_at: string; created_by: { id: string; name: string } };

function history(session: Session, query: Record<string, string>) {
  return session.client.get('/api/history').query(query);
}

async function entries(session: Session, query: Record<string, string>): Promise<Entry[]> {
  const response = await history(session, query);
  expect(response.status).toBe(200);
  return response.body.entries;
}

async function setup() {
  const admin = await createUser({ email: 'admin@example.com', name: 'Asha Admin' });
  const office = await createUser({ email: 'office@example.com', role: 'OFFICE_TEAM', name: 'Omar Office', actorId: admin.id });
  const accountant = await createUser({ email: 'accountant@example.com', role: 'ACCOUNTANT', name: 'Anil Accountant', actorId: admin.id });
  const tiles = await createCategory(admin.id, 'Tiles');
  const marble = await createCategory(admin.id, 'Marble');
  return {
    admin,
    office,
    accountant,
    tiles,
    marble,
    asAdmin: await signIn('admin@example.com'),
    asOffice: await signIn('office@example.com'),
    asAccountant: await signIn('accountant@example.com'),
  };
}

function vendorBody(categoryIds: string[], extra: Record<string, unknown> = {}) {
  return { name: 'Sharma Interiors', phone: '98765 43210', category_ids: categoryIds, locations: ['Pune'], ...extra };
}

describe('history (US5)', () => {
  beforeEach(async () => {
    await resetDatabase();
    resetFileStorage();
  });

  it('records a vendor create, one EDITED entry with the changed fields, nothing for an unchanged save, and archive and restore (US5-3)', async () => {
    const { office, tiles, marble, asOffice } = await setup();
    const created = await asOffice.client.post('/api/vendors').send(vendorBody([tiles.id]));
    expect(created.status).toBe(201);
    const id = created.body.id as string;

    const edited = await asOffice.client.patch(`/api/vendors/${id}`).send(vendorBody([tiles.id, marble.id], { phone: '98765 43211' }));
    expect(edited.status).toBe(200);
    const unchanged = await asOffice.client.patch(`/api/vendors/${id}`).send(vendorBody([tiles.id, marble.id], { phone: '98765 43211' }));
    expect(unchanged.status).toBe(200);
    expect((await asOffice.client.post(`/api/vendors/${id}/archive`)).status).toBe(200);
    expect((await asOffice.client.post(`/api/vendors/${id}/restore`)).status).toBe(200);

    const list = await entries(asOffice, { vendor_id: id });
    expect(list.map((e) => e.action)).toEqual(['RESTORED', 'ARCHIVED', 'EDITED', 'CREATED']);
    expect(list.every((e) => e.created_by.id === office.id && e.created_by.name === 'Omar Office')).toBe(true);
    const edit = list[2];
    expect(Object.keys(edit.changes).sort()).toEqual(['categories', 'phone']);
    expect(edit.changes.phone).toEqual({ from: '98765 43210', to: '98765 43211' });
    expect(edit.changes.categories).toEqual({ from: ['Tiles'], to: ['Marble', 'Tiles'] });
    expect(list[3].changes).toEqual({});
  });

  it('records a project create, one EDITED entry over the compared fields, nothing for an unchanged save, and archive and restore (US5-3)', async () => {
    const { admin, asAdmin } = await setup();
    const created = await asAdmin.client.post('/api/projects').send({ name: 'Kapoor Residence', client_name: 'R. Kapoor', status: 'PLANNED' });
    expect(created.status).toBe(201);
    const id = created.body.id as string;

    const change = { name: 'Kapoor Villa', client_name: 'R. Kapoor', site_location: 'Baner', description: 'Full interiors', status: 'ACTIVE' };
    expect((await asAdmin.client.patch(`/api/projects/${id}`).send(change)).status).toBe(200);
    expect((await asAdmin.client.patch(`/api/projects/${id}`).send(change)).status).toBe(200);
    expect((await asAdmin.client.post(`/api/projects/${id}/archive`)).status).toBe(200);
    expect((await asAdmin.client.post(`/api/projects/${id}/restore`)).status).toBe(200);

    const list = await entries(asAdmin, { project_id: id });
    expect(list.map((e) => e.action)).toEqual(['RESTORED', 'ARCHIVED', 'EDITED', 'CREATED']);
    expect(list.every((e) => e.created_by.id === admin.id)).toBe(true);
    expect(list[2].changes).toEqual({
      name: { from: 'Kapoor Residence', to: 'Kapoor Villa' },
      site_location: { from: null, to: 'Baner' },
      description: { from: null, to: 'Full interiors' },
      status: { from: 'PLANNED', to: 'ACTIVE' },
    });
  });

  it('returns the entries that documents, imports, and advances write (US5-1, US5-2)', async () => {
    const { office, accountant, asOffice, asAccountant, asAdmin } = await setup();

    const project = await asAdmin.client.post('/api/projects').send({ name: 'Lake House', status: 'ACTIVE' });
    const doc = await asOffice.client
      .post(`/api/projects/${project.body.id}/documents`)
      .field('title', 'Plan')
      .field('document_type', 'DRAWING')
      .attach('file', pdfBuffer(), 'plan.pdf');
    expect(doc.status).toBe(201);
    await asOffice.client.post(`/api/documents/${doc.body.id}/archive`);
    await asOffice.client.post(`/api/documents/${doc.body.id}/restore`);
    const docEntries = await entries(asAccountant, { document_id: doc.body.id });
    expect(docEntries.map((e) => e.action)).toEqual(['RESTORED', 'ARCHIVED', 'CREATED']);
    expect(docEntries.every((e) => e.created_by.id === office.id)).toBe(true);

    const csv = csvBuffer(TEMPLATE_HEADINGS, [vendorRow({ Name: 'Imported One', Phone: '91111 22222', Categories: 'Tiles' })]);
    const preview = await asOffice.client.post('/api/vendor-imports/previews').attach('file', csv, 'one.csv');
    expect(preview.status).toBe(201);
    const confirmed = await asOffice.client.post(`/api/vendor-imports/previews/${preview.body.id}/confirm`).send({ approved_rows: [] });
    expect(confirmed.status).toBe(201);
    const runEntries = await entries(asAccountant, { import_run_id: confirmed.body.run.id });
    expect(runEntries).toHaveLength(1);
    expect(runEntries[0]).toMatchObject({ action: 'CREATED', created_by: { id: office.id }, details: { imported_count: 1 } });
    const imported = await prisma.vendor.findFirstOrThrow({ where: { name: 'Imported One' } });
    expect((await entries(asAccountant, { vendor_id: imported.id }))[0]).toMatchObject({ action: 'CREATED', details: { import_run_id: confirmed.body.run.id } });

    const advance = await asAccountant.client
      .post(`/api/projects/${project.body.id}/client-advances`)
      .send({ amount: '50000', received_on: dayOffset(-1) });
    expect(advance.status).toBe(201);
    await asAccountant.client.post(`/api/client-advances/${advance.body.id}/reversal`).send({ reason: 'Keyed twice.' });
    const advanceEntries = await entries(asOffice, { client_advance_id: advance.body.id });
    expect(advanceEntries.map((e) => e.action)).toEqual(['REVERSED', 'CREATED']);
    expect(advanceEntries[0]).toMatchObject({ created_by: { id: accountant.id }, details: { amount: '50000.00', reason: 'Keyed twice.' } });
    expect(advanceEntries[1].details).toMatchObject({ amount: '50000.00', received_on: dayOffset(-1) });
  });

  it('returns the record stamps with names, and no entries for a vendor created before deployment (US5-6)', async () => {
    const { admin, office, tiles, asOffice } = await setup();
    const created = new Date('2025-03-01T05:00:00.000Z');
    const updated = new Date('2025-06-01T08:00:00.000Z');
    const vendor = await prisma.vendor.create({
      data: {
        name: 'Old Vendor',
        phone: '90000 11111',
        gstRegistered: false,
        createdAt: created,
        createdById: admin.id,
        updatedById: office.id,
        categories: { create: [{ categoryId: tiles.id, createdById: admin.id, updatedById: admin.id }] },
      },
    });
    // An explicit value overrides @updatedAt, and Prisma stores it as UTC like every other stamp.
    await prisma.vendor.update({ where: { id: vendor.id }, data: { updatedAt: updated } });

    const response = await history(asOffice, { vendor_id: vendor.id });
    expect(response.status).toBe(200);
    expect(response.body).toEqual({
      record: {
        created_at: created.toISOString(),
        created_by: { id: admin.id, name: 'Asha Admin' },
        updated_at: updated.toISOString(),
        updated_by: { id: office.id, name: 'Omar Office' },
      },
      entries: [],
    });
  });

  it('needs exactly one target as a UUID, and gives 404 for an unknown target', async () => {
    const { asAdmin } = await setup();
    const missing = '00000000-0000-4000-8000-000000000000';
    expect((await history(asAdmin, {})).status).toBe(400);
    expect((await history(asAdmin, { vendor_id: missing, project_id: missing })).status).toBe(400);
    expect((await history(asAdmin, { vendor_id: 'not-a-uuid' })).status).toBe(400);
    expect((await history(asAdmin, { invoice_id: missing })).status).toBe(400);
    for (const key of ['vendor_id', 'project_id', 'document_id', 'import_run_id', 'client_advance_id']) {
      expect((await history(asAdmin, { [key]: missing })).status, key).toBe(404);
    }
  });

  it('lets the Office Team and Accountants read every target and refuses signed-out and revoked people (US5-5, FR-028)', async () => {
    const { accountant, tiles, asAdmin, asOffice, asAccountant } = await setup();
    const vendor = await asAdmin.client.post('/api/vendors').send(vendorBody([tiles.id]));
    const project = await asAdmin.client.post('/api/projects').send({ name: 'Lake House' });
    for (const session of [asOffice, asAccountant]) {
      expect((await history(session, { vendor_id: vendor.body.id })).status).toBe(200);
      expect((await history(session, { project_id: project.body.id })).status).toBe(200);
    }
    expect((await request(app).get('/api/history').query({ vendor_id: vendor.body.id })).status).toBe(401);
    await prisma.staffUser.update({ where: { id: accountant.id }, data: { revokedAt: new Date() } });
    expect((await history(asAccountant, { vendor_id: vendor.body.id })).status).toBe(401);
  });

  it('has no write routes: POST, PATCH, and DELETE on /api/history give 404 and change nothing (US5-4)', async () => {
    const { tiles, asAdmin } = await setup();
    const vendor = await asAdmin.client.post('/api/vendors').send(vendorBody([tiles.id]));
    const before = await prisma.historyEntry.findMany({ orderBy: { id: 'asc' } });
    const entryId = before[0].id;
    expect((await asAdmin.client.post('/api/history').send({ vendor_id: vendor.body.id, action: 'EDITED' })).status).toBe(404);
    expect((await asAdmin.client.patch(`/api/history/${entryId}`).send({ action: 'ARCHIVED' })).status).toBe(404);
    expect((await asAdmin.client.delete(`/api/history/${entryId}`)).status).toBe(404);
    expect(await prisma.historyEntry.findMany({ orderBy: { id: 'asc' } })).toEqual(before);
  });
});

describe('assignment history (US4, FR-013d)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('records assign, edit and remove once on the vendor and once on the project', async () => {
    const { admin, asAdmin: session, tiles } = await setup();
    const project = await createProject(admin.id, 'Lake House');
    const vendor = await createVendor(admin.id, { name: 'Sharma Interiors', phone: '9000000430', categoryId: tiles.id });
    const link = (await session.client.post(`/api/projects/${project.id}/links`).send({ vendor_id: vendor.id, role_on_project: 'Carpentry', scope_of_work: 'Wardrobes', note: 'North wing' })).body;
    expect((await session.client.patch(`/api/links/${link.id}`).send({ role_on_project: 'Carpentry', scope_of_work: 'Wardrobes', note: 'North wing' })).status).toBe(200);
    await session.client.patch(`/api/links/${link.id}`).send({ role_on_project: 'Lead carpenter' });
    await session.client.delete(`/api/links/${link.id}`);

    const names = { vendor: { id: vendor.id, name: 'Sharma Interiors' }, project: { id: project.id, name: 'Lake House' } };
    for (const query of [{ vendor_id: vendor.id }, { project_id: project.id }]) {
      const response = await session.client.get('/api/history').query(query);
      expect(response.status).toBe(200);
      const entries = response.body.entries as { action: string; changes: Record<string, unknown>; details: Record<string, unknown>; created_by: { id: string } }[];
      // The edit that changed nothing wrote no entry.
      expect(entries.map((entry) => entry.action)).toEqual(['UNASSIGNED', 'ASSIGNMENT_EDITED', 'ASSIGNED']);
      const [unassigned, edited, assignedEntry] = entries;
      expect(assignedEntry.details).toEqual({ assignment_id: link.id, ...names, role_on_project: 'Carpentry', scope_of_work: 'Wardrobes', note: 'North wing' });
      expect(edited.details).toEqual({ assignment_id: link.id, ...names });
      expect(edited.changes).toEqual({ role_on_project: { from: 'Carpentry', to: 'Lead carpenter' } });
      expect(unassigned.details).toEqual({ assignment_id: link.id, ...names, role_on_project: 'Lead carpenter', scope_of_work: 'Wardrobes', note: 'North wing' });
      expect(unassigned.created_by.id).toBe(admin.id);
    }
  });

  // Feature 006 (T015, research R6): quotations and purchase orders are history targets readable by every role.
  it('reads client quotation and purchase order history for every role, with 404 and 400 as for other targets', async () => {
    const { admin, asAdmin, asOffice, asAccountant } = await setup();
    const project = await createProject(admin.id, 'Lake House');
    const { quotation, revision } = await createQuotation(admin.id, project.id);
    const approval = await approveRevision(admin.id, revision.id);
    const po = await createPurchaseOrder(admin.id, { projectId: project.id, approvalId: approval.id, amount: '1840000.00' });
    await prisma.historyEntry.create({ data: { clientQuotationId: quotation.id, action: 'CREATED', details: { record_status: 'DRAFT' }, createdById: admin.id, updatedById: admin.id } });
    await prisma.historyEntry.create({ data: { clientPurchaseOrderId: po.id, action: 'CREATED', details: { record_status: 'VERIFIED' }, createdById: admin.id, updatedById: admin.id } });
    for (const session of [asAdmin, asOffice, asAccountant]) {
      expect((await entries(session, { client_quotation_id: quotation.id })).map((e) => e.action)).toEqual(['CREATED']);
      expect((await entries(session, { client_purchase_order_id: po.id })).map((e) => e.details)).toEqual([{ record_status: 'VERIFIED' }]);
    }
    const missing = '00000000-0000-4000-8000-000000000000';
    expect((await history(asAdmin, { client_quotation_id: missing })).status).toBe(404);
    expect((await history(asAdmin, { client_purchase_order_id: missing })).status).toBe(404);
    expect((await history(asAdmin, { client_quotation_id: quotation.id, client_purchase_order_id: po.id })).status).toBe(400);
  });
});

// VM-001 T010: staff accounts as a history target, and the system actor for the two emergency events only
// (FR-041, FR-064, FR-068; DEC-20, DEC-27, SET-20; constitution III).
describe('staff history and the emergency system actor (VM-001 T010)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  async function staffPair() {
    const admin = await createUser({ email: 'admin@example.com', name: 'Asha Admin' });
    const office = await createUser({ email: 'office@example.com', role: 'OFFICE_TEAM', name: 'Omar Office', actorId: admin.id });
    return { admin, office };
  }

  it('records a staff event against the staff account, attributed to the staff member who acted', async () => {
    const { admin, office } = await staffPair();
    await prisma.$transaction((tx) => recordHistory(tx, { target: { staffUserId: office.id }, action: 'ROLE_CHANGED', actorId: admin.id, changes: { role: { from: 'OFFICE_TEAM', to: 'ACCOUNTANT' } } }));
    const [entry] = await prisma.historyEntry.findMany({ where: { staffUserId: office.id } });
    expect(entry).toMatchObject({ action: 'ROLE_CHANGED', staffUserId: office.id, createdById: admin.id, updatedById: admin.id, systemActor: null });
  });

  it('records an emergency event under ICON Emergency Recovery, with the custodian and reason and no staff author', async () => {
    const { admin } = await staffPair();
    for (const action of ['EMERGENCY_PASSWORD_RESET', 'EMERGENCY_CONTACT_CORRECTION'] as const) {
      await prisma.$transaction((tx) => recordEmergencyHistory(tx, { staffUserId: admin.id, action, authorisedBy: 'Recovery Custodian (Director)', reason: 'Lost access to registered email' }));
    }
    const entries = await prisma.historyEntry.findMany({ where: { staffUserId: admin.id }, include: { createdBy: true }, orderBy: { action: 'asc' } });
    expect(entries.map((entry) => entry.action).sort()).toEqual(['EMERGENCY_CONTACT_CORRECTION', 'EMERGENCY_PASSWORD_RESET']);
    for (const entry of entries) {
      expect(entry).toMatchObject({ systemActor: 'ICON_EMERGENCY_RECOVERY', createdById: null, updatedById: null });
      expect(entry.details).toEqual({ authorised_by: 'Recovery Custodian (Director)', reason: 'Lost access to registered email' });
      expect(historyAuthor(entry)).toEqual({ id: null, name: 'ICON Emergency Recovery' });
    }
  });

  it('shows a staff author as that person', async () => {
    const { admin } = await staffPair();
    expect(historyAuthor({ createdBy: { id: admin.id, name: 'Asha Admin' }, systemActor: null })).toEqual({ id: admin.id, name: 'Asha Admin' });
  });

  it('refuses passwords, codes and identity documents in staff and emergency history details', async () => {
    const { admin, office } = await staffPair();
    for (const details of [{ password: 'x' }, { new_password: 'x' }, { password_hash: 'x' }, { otp: '123456' }, { code: '123456' }, { nested: { temporary_password: 'x' } }, { identity_document: 'scan' }]) {
      await expect(prisma.$transaction((tx) => recordHistory(tx, { target: { staffUserId: office.id }, action: 'PASSWORD_RESET', actorId: admin.id, details }))).rejects.toThrow(/secret/i);
    }
    expect(await prisma.historyEntry.count({ where: { staffUserId: office.id } })).toBe(0);
  });

  it('is enforced by the database: the system actor only on the two emergency events, never with staff columns, and exactly one target', async () => {
    const { admin, office } = await staffPair();
    const insert = (columns: string, values: string) => prisma.$executeRawUnsafe(`INSERT INTO history_entries (id, ${columns}, updated_at) VALUES (gen_random_uuid(), ${values}, now())`);
    await expect(insert('staff_user_id, action, system_actor', `'${admin.id}', 'ROLE_CHANGED', 'ICON_EMERGENCY_RECOVERY'`)).rejects.toThrow(/history_entries_system_actor_ck/);
    await expect(insert('staff_user_id, action, system_actor, created_by, updated_by', `'${admin.id}', 'EMERGENCY_PASSWORD_RESET', 'ICON_EMERGENCY_RECOVERY', '${office.id}', '${office.id}'`)).rejects.toThrow(/history_entries_actor_ck/);
    await expect(insert('staff_user_id, action', `'${admin.id}', 'ROLE_CHANGED'`)).rejects.toThrow(/history_entries_actor_ck/);
    const project = await createProject(admin.id, 'Lake House');
    await expect(insert('staff_user_id, project_id, action, created_by, updated_by', `'${admin.id}', '${project.id}', 'EDITED', '${admin.id}', '${admin.id}'`)).rejects.toThrow(/history_entries_target_ck/);
    await expect(insert('action, created_by, updated_by', `'EDITED', '${admin.id}', '${admin.id}'`)).rejects.toThrow(/history_entries_target_ck/);
    // T048: an invitation is one more possible target, still exactly one per entry.
    const invitation = await prisma.staffInvitation.create({ data: { contactKind: 'EMAIL', contactValue: 'nina@example.com', role: 'OFFICE_TEAM', expiresAt: new Date(Date.now() + 86_400_000), createdById: admin.id, updatedById: admin.id } });
    await expect(insert('staff_invitation_id, staff_user_id, action, created_by, updated_by', `'${invitation.id}', '${admin.id}', 'INVITED', '${admin.id}', '${admin.id}'`)).rejects.toThrow(/history_entries_target_ck/);
    await expect(insert('staff_invitation_id, action, created_by, updated_by', `'${invitation.id}', 'INVITED', '${admin.id}', '${admin.id}'`)).resolves.toBe(1);
    await expect(insert('staff_user_id, action, system_actor', `'${admin.id}', 'EMERGENCY_CONTACT_CORRECTION', 'ICON_EMERGENCY_RECOVERY'`)).resolves.toBe(1);
  });
});

// VM-001 T046 (approved 2026-12-02; FR-041, FR-067): staff-account and invitation history are readable by
// Administrators only. Vendor and project history keep their existing permissions.
describe('reading staff and invitation history (VM-001 T046)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('shows an Administrator a staff account\'s history and an invitation\'s history, with the emergency system actor named', async () => {
    const admin = await createUser({ email: 'admin@example.com', name: 'Asha Admin' });
    const office = await createUser({ email: 'office@example.com', role: 'OFFICE_TEAM', name: 'Omar Office', actorId: admin.id });
    const asAdmin = await signIn('admin@example.com');
    await asAdmin.client.patch(`/api/staff/${office.id}`).send({ role: 'ACCOUNTANT' });
    await prisma.$transaction((tx) => recordEmergencyHistory(tx, { staffUserId: admin.id, action: 'EMERGENCY_PASSWORD_RESET', authorisedBy: 'Custodian', reason: 'Lost access' }));
    const invitation = (await asAdmin.client.post('/api/staff/invitations').send({ contact_kind: 'EMAIL', contact: 'nina@example.com', role: 'OFFICE_TEAM' })).body;

    const officeHistory = await entries(asAdmin, { staff_user_id: office.id });
    expect(officeHistory.map((entry) => [entry.action, entry.created_by])).toEqual([['ROLE_CHANGED', { id: admin.id, name: 'Asha Admin' }]]);
    const adminHistory = await entries(asAdmin, { staff_user_id: admin.id });
    expect(adminHistory.map((entry) => [entry.action, entry.created_by])).toEqual([['EMERGENCY_PASSWORD_RESET', { id: null, name: 'ICON Emergency Recovery' }]]);
    const invitationHistory = await entries(asAdmin, { staff_invitation_id: invitation.id });
    expect(invitationHistory.map((entry) => entry.action)).toEqual(['INVITED']);
    expect((await history(asAdmin, { staff_user_id: '00000000-0000-0000-0000-000000000000' })).status).toBe(404);
  });

  it('refuses staff and invitation history to Office Team and Accountants, and keeps their vendor and project history', async () => {
    const admin = await createUser({ email: 'admin@example.com' });
    const asAdmin = await signIn('admin@example.com');
    const invitation = (await asAdmin.client.post('/api/staff/invitations').send({ contact_kind: 'EMAIL', contact: 'nina@example.com', role: 'OFFICE_TEAM' })).body;
    const { id: categoryId } = await createCategory(admin.id, 'Tiles');
    const vendor = (await asAdmin.client.post('/api/vendors').send({ name: 'Mehta', phone: '9000000971', category_ids: [categoryId] })).body;
    const project = (await asAdmin.client.post('/api/projects').send({ name: 'Lake House', status: 'ACTIVE' })).body;
    for (const role of ['OFFICE_TEAM', 'ACCOUNTANT'] as const) {
      const email = `${role.toLowerCase()}@example.com`;
      await createUser({ email, role, actorId: admin.id });
      const session = await signIn(email);
      expect((await history(session, { staff_user_id: admin.id })).status).toBe(403);
      expect((await history(session, { staff_invitation_id: invitation.id })).status).toBe(403);
      expect((await history(session, { vendor_id: vendor.id })).status).toBe(200);
      expect((await history(session, { project_id: project.id })).status).toBe(200);
    }
  });
});
