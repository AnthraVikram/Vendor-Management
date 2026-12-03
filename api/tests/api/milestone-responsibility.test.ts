import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import { createTimelineItem, createVendor, dayOffset, resetDatabase } from '../helpers';
import { addMilestone, addTask, vm002Setup } from '../milestone-fixtures';

// VM-002 T020, T021: milestone responsibility and link-removal clearing (FR-004 to FR-007, FR-061).
describe('milestone responsibility (US-08)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('assigns one vendor, then several, with history (US8-1, US8-2, FR-004)', async () => {
    const { client, project, vendor, other } = await vm002Setup();
    const milestone = await addMilestone(client, project.id);
    const one = await client.put(`/api/milestones/${milestone.id}/responsibility`).send({ kind: 'VENDORS', vendor_ids: [vendor.id] });
    expect(one.status).toBe(200);
    expect(one.body).toMatchObject({ responsible_kind: 'VENDORS', vendors: [{ id: vendor.id, name: 'Sri Electricals', archived: false }] });
    const both = await client.put(`/api/milestones/${milestone.id}/responsibility`).send({ kind: 'VENDORS', vendor_ids: [vendor.id, other.id, other.id] });
    expect(both.body.vendors.map((row: { name: string }) => row.name)).toEqual(['AquaFix Plumbing', 'Sri Electricals']);
    // The first vendor's row stays current; only the new vendor gets a row.
    expect(await prisma.milestoneVendor.count({ where: { milestoneId: milestone.id } })).toBe(2);
    const entries = await prisma.historyEntry.findMany({ where: { projectId: project.id, action: 'EDITED' }, orderBy: { createdAt: 'asc' } });
    expect(entries.map((entry) => entry.changes)).toEqual([
      { responsible: { from: 'No responsible party', to: 'Sri Electricals' } },
      { responsible: { from: 'Sri Electricals', to: 'AquaFix Plumbing, Sri Electricals' } },
    ]);
  });

  it('sets Firm team or no responsible party, ending vendor rows without deleting them (FR-004)', async () => {
    const { client, project, vendor } = await vm002Setup();
    const milestone = await addMilestone(client, project.id);
    await client.put(`/api/milestones/${milestone.id}/responsibility`).send({ kind: 'VENDORS', vendor_ids: [vendor.id] });
    const firm = await client.put(`/api/milestones/${milestone.id}/responsibility`).send({ kind: 'FIRM_TEAM' });
    expect(firm.body).toMatchObject({ responsible_kind: 'FIRM_TEAM', vendors: [] });
    const rows = await prisma.milestoneVendor.findMany({ where: { milestoneId: milestone.id } });
    expect(rows).toHaveLength(1);
    expect(rows[0].removedAt).not.toBeNull();
    expect((await client.put(`/api/milestones/${milestone.id}/responsibility`).send({ kind: 'NONE' })).body.responsible_kind).toBe('NONE');
  });

  it('refuses a vendor not linked to the project, an archived vendor, or Vendors with none named (FR-005)', async () => {
    const { client, project, admin, category, vendor } = await vm002Setup();
    const milestone = await addMilestone(client, project.id);
    const stranger = await createVendor(admin.id, { name: 'Unlinked Co', phone: '9000000499', categoryId: category.id });
    const unlinked = await client.put(`/api/milestones/${milestone.id}/responsibility`).send({ kind: 'VENDORS', vendor_ids: [stranger.id] });
    expect(unlinked.status).toBe(409);
    expect(unlinked.body.code).toBe('VENDOR_NOT_LINKED');
    expect((await client.put(`/api/milestones/${milestone.id}/responsibility`).send({ kind: 'VENDORS', vendor_ids: [] })).status).toBe(400);
    expect((await client.put(`/api/milestones/${milestone.id}/responsibility`).send({ kind: 'FIRM_TEAM', vendor_ids: [vendor.id] })).status).toBe(400);
    await prisma.vendor.update({ where: { id: vendor.id }, data: { archived: true } });
    const archived = await client.put(`/api/milestones/${milestone.id}/responsibility`).send({ kind: 'VENDORS', vendor_ids: [vendor.id] });
    expect(archived.status).toBe(409);
    expect(archived.body.code).toBe('VENDOR_ARCHIVED');
    expect(await prisma.milestoneVendor.count()).toBe(0);
  });

  it('keeps an assigned vendor that is later archived, with an archived marker (FR-006)', async () => {
    const { client, project, vendor } = await vm002Setup();
    const milestone = await addMilestone(client, project.id);
    await client.put(`/api/milestones/${milestone.id}/responsibility`).send({ kind: 'VENDORS', vendor_ids: [vendor.id] });
    await prisma.vendor.update({ where: { id: vendor.id }, data: { archived: true } });
    const board = await client.get(`/api/projects/${project.id}/board`);
    expect(board.body.milestones[0].vendors).toEqual([{ id: vendor.id, name: 'Sri Electricals', archived: true }]);
    // Saving the same set again keeps the archived vendor; it is not a new assignment.
    expect((await client.put(`/api/milestones/${milestone.id}/responsibility`).send({ kind: 'VENDORS', vendor_ids: [vendor.id] })).status).toBe(200);
  });

  it('shows the milestone responsibility on its tasks (FR-015)', async () => {
    const { client, project, vendor } = await vm002Setup();
    const milestone = await addMilestone(client, project.id);
    await addTask(client, project.id, { milestone_id: milestone.id });
    await client.put(`/api/milestones/${milestone.id}/responsibility`).send({ kind: 'VENDORS', vendor_ids: [vendor.id] });
    const board = await client.get(`/api/projects/${project.id}/board`);
    expect(board.body.milestones[0].tasks[0].responsible).toEqual({ kind: 'VENDORS', vendors: [{ id: vendor.id, name: 'Sri Electricals', archived: false }] });
  });
});

describe('vendor link removal (FR-007, FR-061; T021)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('ends only that vendor on that project, keeps other vendors, and records actor and time (US8-4)', async () => {
    const { admin, client, project, vendor, other } = await vm002Setup();
    const both = await addMilestone(client, project.id, { name: 'Both' });
    const onlyFirst = await addMilestone(client, project.id, { name: 'Only first' });
    await client.put(`/api/milestones/${both.id}/responsibility`).send({ kind: 'VENDORS', vendor_ids: [vendor.id, other.id] });
    await client.put(`/api/milestones/${onlyFirst.id}/responsibility`).send({ kind: 'VENDORS', vendor_ids: [vendor.id] });
    const link = await prisma.vendorProjectLink.findFirstOrThrow({ where: { vendorId: vendor.id, projectId: project.id } });

    const removed = await client.delete(`/api/links/${link.id}`);
    expect(removed.status).toBe(200);
    expect(removed.body.cleared_milestone_ids.sort()).toEqual([both.id, onlyFirst.id].sort());
    expect(removed.body).not.toHaveProperty('cleared_timeline_item_ids');

    const board = await client.get(`/api/projects/${project.id}/board`);
    const byName = Object.fromEntries(board.body.milestones.map((row: { name: string }) => [row.name, row]));
    expect(byName.Both).toMatchObject({ responsible_kind: 'VENDORS', vendors: [{ id: other.id }] });
    // With no vendor left, the milestone has no responsible party.
    expect(byName['Only first']).toMatchObject({ responsible_kind: 'NONE', vendors: [] });
    const ended = await prisma.milestoneVendor.findMany({ where: { vendorId: vendor.id } });
    expect(ended.every((row) => row.removedAt && row.removedById === admin.id)).toBe(true);
    const entries = await prisma.historyEntry.findMany({ where: { projectId: project.id, action: 'EDITED', details: { path: ['cause'], equals: 'LINK_REMOVED' } } });
    expect(entries).toHaveLength(2);
  });

  it('clears on an archived project too (FR-007, FR-061)', async () => {
    const { client, project, vendor } = await vm002Setup();
    const milestone = await addMilestone(client, project.id);
    await client.put(`/api/milestones/${milestone.id}/responsibility`).send({ kind: 'VENDORS', vendor_ids: [vendor.id] });
    await prisma.project.update({ where: { id: project.id }, data: { archived: true } });
    const link = await prisma.vendorProjectLink.findFirstOrThrow({ where: { vendorId: vendor.id, projectId: project.id } });
    const removed = await client.delete(`/api/links/${link.id}`);
    expect(removed.body.cleared_milestone_ids).toEqual([milestone.id]);
  });

  it('no longer changes legacy timeline items or writes responsibility changes for them (spec 16.1 item 8)', async () => {
    const { admin, client, project, vendor } = await vm002Setup();
    const item = await createTimelineItem(admin.id, { projectId: project.id, name: 'Old activity', deadline: dayOffset(3), responsibleVendorId: vendor.id });
    const before = await prisma.timelineItem.findUniqueOrThrow({ where: { id: item.id } });
    const link = await prisma.vendorProjectLink.findFirstOrThrow({ where: { vendorId: vendor.id, projectId: project.id } });
    await client.delete(`/api/links/${link.id}`);
    expect(await prisma.timelineItem.findUniqueOrThrow({ where: { id: item.id } })).toEqual(before);
    expect(await prisma.timelineResponsibleChange.count()).toBe(0);
  });
});
