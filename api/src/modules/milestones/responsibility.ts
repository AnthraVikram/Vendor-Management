import type { MilestoneResponsibleKind, Prisma } from '@prisma/client';
import { recordHistory } from '../../lib/history';
import { HttpError } from '../../lib/http';
import { assertMilestoneWritable, assertProjectWritable, lockMilestones, responsibleLabel } from './shared';

// VM-002 milestone responsibility (FR-004 to FR-007). Vendor rows are ended, never deleted; each change is in history.

// T020: Firm team, none, or one or more vendors with a current project link. A vendor already assigned stays even if
// it was archived since (FR-006); only a newly added vendor must be linked and active (FR-005).
export async function setResponsibility(
  tx: Prisma.TransactionClient,
  input: { milestoneId: string; kind: MilestoneResponsibleKind; vendorIds: string[]; actorId: string },
): Promise<void> {
  await lockMilestones(tx, [input.milestoneId]);
  const milestone = await tx.milestone.findUnique({
    where: { id: input.milestoneId },
    include: { project: true, vendors: { where: { removedAt: null }, include: { vendor: { select: { id: true, name: true } } } } },
  });
  if (!milestone) throw new HttpError(404, 'Milestone not found.');
  assertProjectWritable(milestone.project);
  assertMilestoneWritable(milestone);

  const wanted = new Set(input.kind === 'VENDORS' ? input.vendorIds : []);
  const current = new Map(milestone.vendors.map((row) => [row.vendorId, row]));
  const added = [...wanted].filter((id) => !current.has(id));
  const addedVendors = [];
  for (const vendorId of added) {
    const vendor = await tx.vendor.findUnique({ where: { id: vendorId } });
    if (!vendor) throw new HttpError(404, 'Vendor not found.');
    if (vendor.archived) throw new HttpError(409, `${vendor.name} is archived and cannot be made responsible.`, { code: 'VENDOR_ARCHIVED' });
    const link = await tx.vendorProjectLink.findFirst({ where: { vendorId, projectId: milestone.projectId, removedAt: null } });
    if (!link) throw new HttpError(409, `${vendor.name} is not linked to this project. Assign the vendor to the project first.`, { code: 'VENDOR_NOT_LINKED' });
    addedVendors.push(vendor);
  }

  const ended = milestone.vendors.filter((row) => !wanted.has(row.vendorId));
  if (ended.length > 0) {
    await tx.milestoneVendor.updateMany({
      where: { id: { in: ended.map((row) => row.id) } },
      data: { removedAt: new Date(), removedById: input.actorId, updatedById: input.actorId },
    });
  }
  for (const vendor of addedVendors) {
    await tx.milestoneVendor.create({ data: { milestoneId: milestone.id, vendorId: vendor.id, createdById: input.actorId, updatedById: input.actorId } });
  }
  await tx.milestone.update({ where: { id: milestone.id }, data: { responsibleKind: input.kind, updatedById: input.actorId } });

  const from = responsibleLabel(milestone.responsibleKind, milestone.vendors.map((row) => row.vendor));
  const kept = milestone.vendors.filter((row) => wanted.has(row.vendorId)).map((row) => row.vendor);
  const to = responsibleLabel(input.kind, [...kept, ...addedVendors]);
  if (from !== to) {
    await recordHistory(tx, {
      target: { projectId: milestone.projectId },
      action: 'EDITED',
      actorId: input.actorId,
      changes: { responsible: { from, to } },
      details: { milestone: { id: milestone.id, name: milestone.name } },
    });
  }
}

// T021 (FR-007, FR-061): removing a vendor's project link ends that vendor's responsibility on the project's
// milestones, keeps every other vendor, and works on an archived project. A milestone left with no vendor has no
// responsible party. Returns the milestones changed.
export async function endVendorOnProject(
  tx: Prisma.TransactionClient,
  input: { vendor: { id: string; name: string }; projectId: string; actorId: string },
): Promise<string[]> {
  const rows = await tx.milestoneVendor.findMany({
    where: { vendorId: input.vendor.id, removedAt: null, milestone: { projectId: input.projectId } },
    select: { id: true, milestoneId: true },
  });
  const milestoneIds = [...new Set(rows.map((row) => row.milestoneId))].sort();
  if (milestoneIds.length === 0) return [];
  await lockMilestones(tx, milestoneIds);
  for (const milestoneId of milestoneIds) {
    const milestone = await tx.milestone.findUniqueOrThrow({
      where: { id: milestoneId },
      include: { vendors: { where: { removedAt: null }, include: { vendor: { select: { id: true, name: true } } } } },
    });
    const remaining = milestone.vendors.filter((row) => row.vendorId !== input.vendor.id).map((row) => row.vendor);
    await tx.milestoneVendor.updateMany({
      where: { milestoneId, vendorId: input.vendor.id, removedAt: null },
      data: { removedAt: new Date(), removedById: input.actorId, updatedById: input.actorId },
    });
    const kind: MilestoneResponsibleKind = milestone.responsibleKind === 'VENDORS' && remaining.length === 0 ? 'NONE' : milestone.responsibleKind;
    await tx.milestone.update({ where: { id: milestoneId }, data: { responsibleKind: kind, updatedById: input.actorId } });
    await recordHistory(tx, {
      target: { projectId: input.projectId },
      action: 'EDITED',
      actorId: input.actorId,
      changes: {
        responsible: { from: responsibleLabel(milestone.responsibleKind, milestone.vendors.map((row) => row.vendor)), to: responsibleLabel(kind, remaining) },
      },
      details: { milestone: { id: milestone.id, name: milestone.name }, vendor: input.vendor, cause: 'LINK_REMOVED' },
    });
  }
  return milestoneIds;
}
