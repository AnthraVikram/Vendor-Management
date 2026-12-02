import { Router } from 'express';
import { z } from 'zod';
import type { Prisma, StaffInvitation, StaffRole, StaffUser } from '@prisma/client';
import { prisma } from '../../db';
import { CONTACT_MESSAGES, contactHolder, contactLabel, normaliseContact, type ContactKindName } from '../../lib/contacts';
import { recordHistory } from '../../lib/history';
import { HttpError } from '../../lib/http';
import { hashPassword } from '../../lib/passwords';
import { leavesNoActiveAdministrator } from '../../lib/last-admin';
import { changesOwnRole } from '../../lib/own-role';
import { accountMarks, invitationStatus } from '../../lib/staff-status';
import { invalidateCodes, startCode } from '../auth/codes';
import { asyncRoute } from '../async-route';

// Administrator-only staff management (VM-001 US-05; mounted behind requireRole('ADMINISTRATOR') in app.ts).

const ROLE = z.enum(['ADMINISTRATOR', 'OFFICE_TEAM', 'ACCOUNTANT']);
const KIND = z.enum(['EMAIL', 'MOBILE']);
const INVITATION_DAYS = 7;
const idSchema = z.string().uuid();

const invitationSchema = z.object({ contact_kind: KIND, contact: z.string(), role: ROLE }).strict();
const contactSchema = z.object({ kind: KIND, value: z.string() }).strict();

// SET-24: no name; DEC-24(b): no phone, since contacts change only through POST /staff/:id/contacts with OTP.
const patchSchema = z
  .object({
    role: ROLE.optional(),
    password: z.string().optional(),
    revoked: z.boolean().optional(),
  })
  .strict();

function presentAccount(user: StaffUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    email_verified: user.emailVerifiedAt !== null,
    phone: user.phone,
    phone_verified: user.phoneVerifiedAt !== null,
    role: user.role,
    revoked: user.revokedAt !== null,
    status: user.revokedAt ? 'REVOKED' : 'ACTIVE',
    marks: accountMarks(user),
    has_picture: user.pictureStorageKey !== null,
  };
}

function presentInvitation(invitation: StaffInvitation & { createdBy?: { id: string; name: string } }) {
  return {
    id: invitation.id,
    contact_kind: invitation.contactKind,
    contact_value: invitation.contactValue,
    role: invitation.role,
    status: invitationStatus(invitation),
    expires_at: invitation.expiresAt.toISOString(),
    created_at: invitation.createdAt.toISOString(),
    invited_by: invitation.createdBy ?? null,
    staff_user_id: invitation.staffUserId,
  };
}

function contactInUse(kind: ContactKindName): HttpError {
  return new HttpError(409, `This ${contactLabel(kind)} already belongs to a staff account. Correct that account's contact details instead of inviting it again.`, {
    code: 'CONTACT_IN_USE',
  });
}

async function lockInvitation(tx: Prisma.TransactionClient, id: string): Promise<StaffInvitation> {
  await tx.$queryRaw`SELECT id FROM staff_invitations WHERE id = ${id}::uuid FOR UPDATE`;
  const invitation = await tx.staffInvitation.findUnique({ where: { id } });
  if (!invitation) throw new HttpError(404, 'Invitation not found.');
  return invitation;
}

// Pending invitations past their 7 days are stored as Expired before a new one for the same contact (one pending each).
async function expireLapsed(tx: Prisma.TransactionClient, contactValue: string, actor: string, now: Date) {
  await tx.staffInvitation.updateMany({
    where: { contactValue, status: 'PENDING', expiresAt: { lte: now } },
    data: { status: 'EXPIRED', updatedById: actor },
  });
}

async function issueInvitation(
  tx: Prisma.TransactionClient,
  input: { kind: ContactKindName; value: string; role: StaffRole; actor: string },
  now: Date,
): Promise<StaffInvitation> {
  const invitation = await tx.staffInvitation.create({
    data: {
      contactKind: input.kind,
      contactValue: input.value,
      role: input.role,
      expiresAt: new Date(now.getTime() + INVITATION_DAYS * 86_400_000),
      createdById: input.actor,
      updatedById: input.actor,
    },
  });
  await startCode(tx, { purpose: 'INVITATION', owner: { invitationId: invitation.id }, kind: input.kind, destination: input.value, actorId: input.actor }, now);
  return invitation;
}

// Invitation events are recorded against the invitation itself (T048, approved 2026-12-02), attributed to the acting
// Administrator; they never appear in that Administrator's own account history.
function invitationDetails(invitation: StaffInvitation) {
  return { contact_kind: invitation.contactKind, contact_value: invitation.contactValue, role: invitation.role };
}

export const staffRouter = Router();

staffRouter.get(
  '/',
  asyncRoute(async (_req, res) => {
    const [users, invitations] = await Promise.all([
      prisma.staffUser.findMany({ orderBy: { name: 'asc' } }),
      prisma.staffInvitation.findMany({ include: { createdBy: { select: { id: true, name: true } } }, orderBy: { createdAt: 'desc' } }),
    ]);
    const accounts = users.map(presentAccount);
    res.json({
      accounts,
      invitations: invitations.map(presentInvitation),
      // AUD-15.7: active accounts still awaiting verification or needing a contact correction.
      needs_attention: accounts
        .filter((account) => !account.revoked && account.marks.some((mark) => mark === 'AWAITING_VERIFICATION' || mark === 'REQUIRES_CONTACT_CORRECTION'))
        .map((account) => account.id),
    });
  }),
);

staffRouter.post(
  '/invitations',
  asyncRoute(async (req, res) => {
    const body = invitationSchema.parse(req.body);
    const value = normaliseContact(body.contact_kind, body.contact);
    if (!value) throw new HttpError(400, 'Check the highlighted fields.', { fields: { contact: CONTACT_MESSAGES[body.contact_kind] } });
    const actor = req.staff!.id;
    const now = new Date();
    const invitation = await prisma.$transaction(async (tx) => {
      // PO-8: a contact held by any staff account, verified, unverified or revoked, is never invited again.
      if (await contactHolder(tx, body.contact_kind, value)) throw contactInUse(body.contact_kind);
      await expireLapsed(tx, value, actor, now);
      if (await tx.staffInvitation.findFirst({ where: { contactValue: value, status: 'PENDING' } })) {
        throw new HttpError(409, 'A pending invitation already exists for this contact. Issue a fresh invitation from it instead.', { code: 'INVITATION_PENDING' });
      }
      const created = await issueInvitation(tx, { kind: body.contact_kind, value, role: body.role, actor }, now);
      await recordHistory(tx, { target: { staffInvitationId: created.id }, action: 'INVITED', actorId: actor, details: invitationDetails(created) });
      return created;
    });
    res.status(201).json(presentInvitation(invitation));
  }),
);

// FR-008: a fresh invitation replaces a pending or expired one, invalidating its codes and starting a new 7 days.
staffRouter.post(
  '/invitations/:id/replace',
  asyncRoute(async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const actor = req.staff!.id;
    const now = new Date();
    const fresh = await prisma.$transaction(async (tx) => {
      const old = await lockInvitation(tx, id);
      if (old.status !== 'PENDING' && old.status !== 'EXPIRED') {
        throw new HttpError(409, `This invitation is ${invitationStatus(old).toLowerCase()} and cannot be replaced.`, { code: 'INVITATION_NOT_REPLACEABLE' });
      }
      if (await contactHolder(tx, old.contactKind, old.contactValue)) throw contactInUse(old.contactKind);
      await invalidateCodes(tx, { invitationId: old.id }, null, actor, now);
      // The old row leaves Pending before the new one is created (one pending per contact), then names its replacement.
      await tx.staffInvitation.update({ where: { id: old.id }, data: { status: 'EXPIRED', updatedById: actor } });
      const created = await issueInvitation(tx, { kind: old.contactKind, value: old.contactValue, role: old.role, actor }, now);
      await tx.staffInvitation.update({ where: { id: old.id }, data: { status: 'REPLACED', replacedById: created.id, updatedById: actor } });
      await recordHistory(tx, { target: { staffInvitationId: old.id }, action: 'INVITATION_REPLACED', actorId: actor, details: { ...invitationDetails(old), replaced_by: created.id } });
      await recordHistory(tx, { target: { staffInvitationId: created.id }, action: 'INVITED', actorId: actor, details: { ...invitationDetails(created), replaces: old.id } });
      return created;
    });
    res.status(201).json(presentInvitation(fresh));
  }),
);

// SET-22: only a pending invitation can be revoked; its code stops working.
staffRouter.post(
  '/invitations/:id/revoke',
  asyncRoute(async (req, res) => {
    const id = idSchema.parse(req.params.id);
    const actor = req.staff!.id;
    const revoked = await prisma.$transaction(async (tx) => {
      const invitation = await lockInvitation(tx, id);
      if (invitation.status !== 'PENDING') {
        throw new HttpError(409, `This invitation is ${invitationStatus(invitation).toLowerCase()} and cannot be revoked.`, { code: 'INVITATION_NOT_PENDING' });
      }
      await invalidateCodes(tx, { invitationId: invitation.id }, null, actor);
      const saved = await tx.staffInvitation.update({ where: { id }, data: { status: 'REVOKED', updatedById: actor } });
      await recordHistory(tx, { target: { staffInvitationId: invitation.id }, action: 'INVITATION_REVOKED', actorId: actor, details: invitationDetails(invitation) });
      return saved;
    });
    res.json(presentInvitation(revoked));
  }),
);

staffRouter.patch(
  '/:id',
  asyncRoute(async (req, res) => {
    const body = patchSchema.parse(req.body);
    const targetId = idSchema.parse(req.params.id);
    const actor = req.staff!.id;
    // FR-022: an Administrator's reset never replaces the current-password rule for their own password.
    if (body.password !== undefined && targetId === actor) {
      throw new HttpError(403, 'Change your own password from your profile, with your current password.', { code: 'OWN_PASSWORD' });
    }
    const updated = await prisma.$transaction(async (tx) => {
      // Lock the target and every active administrator so concurrent revokes and demotions run one at a time.
      await tx.$queryRaw`SELECT id FROM staff_users WHERE id = ${targetId}::uuid OR (role = 'ADMINISTRATOR' AND revoked_at IS NULL) ORDER BY id FOR UPDATE`;
      const target = await tx.staffUser.findUnique({ where: { id: targetId } });
      if (!target) throw new HttpError(404, 'Staff account not found.');
      if (changesOwnRole({ callerId: actor, targetId: target.id, currentRole: target.role, nextRole: body.role })) {
        throw new HttpError(403, 'You cannot change your own role.', { code: 'OWN_ROLE' });
      }
      if (body.revoked === true && target.revokedAt) {
        throw new HttpError(409, 'The account is already revoked.', { code: 'ALREADY_REVOKED' });
      }
      const nextRole = body.role ?? target.role;
      const nextRevoked = body.revoked === undefined ? target.revokedAt !== null : body.revoked;
      const activeAdmins = await tx.staffUser.count({ where: { role: 'ADMINISTRATOR', revokedAt: null } });
      if (
        leavesNoActiveAdministrator({
          activeAdministratorCount: activeAdmins,
          targetIsActiveAdministrator: target.role === 'ADMINISTRATOR' && target.revokedAt === null,
          willBeActiveAdministrator: nextRole === 'ADMINISTRATOR' && !nextRevoked,
        })
      ) {
        throw new HttpError(409, 'The firm must keep one active administrator.', { code: 'LAST_ADMINISTRATOR' });
      }
      const data: Prisma.StaffUserUpdateInput = { updatedBy: { connect: { id: actor } } };
      if (body.role) data.role = body.role;
      if (body.password !== undefined) data.passwordHash = await hashPassword(body.password);
      if (body.revoked === true) data.revokedAt = new Date();
      if (body.revoked === false) data.revokedAt = null;
      const saved = await tx.staffUser.update({ where: { id: target.id }, data });

      // FR-021, FR-037: revoking or resetting another person's password ends every session; restoring brings none back.
      if (body.revoked === true || body.password !== undefined) {
        await tx.session.updateMany({ where: { staffUserId: target.id, revokedAt: null }, data: { revokedAt: new Date(), updatedById: actor } });
      }
      if (body.revoked === true) await invalidateCodes(tx, { staffUserId: target.id }, null, actor);

      // FR-041: each change in history against the staff account, never with a password.
      const target_ = { staffUserId: target.id };
      if (body.role && body.role !== target.role) {
        await recordHistory(tx, { target: target_, action: 'ROLE_CHANGED', actorId: actor, changes: { role: { from: target.role, to: body.role } } });
      }
      if (body.revoked === true) await recordHistory(tx, { target: target_, action: 'REVOKED', actorId: actor });
      if (body.revoked === false && target.revokedAt) await recordHistory(tx, { target: target_, action: 'RESTORED', actorId: actor });
      if (body.password !== undefined) await recordHistory(tx, { target: target_, action: 'PASSWORD_RESET', actorId: actor, details: { by: 'ADMINISTRATOR' } });
      return saved;
    });
    res.json(presentAccount(updated));
  }),
);

// DEC-24(b): an Administrator corrects another person's email or mobile. The new contact is saved only as a pending
// code challenge; it becomes active when that person verifies it with the code. No one can mark it verified here.
staffRouter.post(
  '/:id/contacts',
  asyncRoute(async (req, res) => {
    const body = contactSchema.parse(req.body);
    const targetId = idSchema.parse(req.params.id);
    const actor = req.staff!.id;
    if (targetId === actor) {
      throw new HttpError(403, 'Change your own contact details from your profile.', { code: 'OWN_CONTACT' });
    }
    const value = normaliseContact(body.kind, body.value);
    if (!value) throw new HttpError(400, 'Check the highlighted fields.', { fields: { value: CONTACT_MESSAGES[body.kind] } });
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT id FROM staff_users WHERE id = ${targetId}::uuid FOR UPDATE`;
      const target = await tx.staffUser.findUnique({ where: { id: targetId } });
      if (!target) throw new HttpError(404, 'Staff account not found.');
      // AUD-15.6: a revoked account is sent no verification request.
      if (target.revokedAt) throw new HttpError(409, 'This account is revoked. Restore it before correcting its contact details.', { code: 'ACCOUNT_REVOKED' });
      if (await contactHolder(tx, body.kind, value, target.id)) throw contactInUse(body.kind);
      const current = body.kind === 'EMAIL' ? target.email === value && target.emailVerifiedAt : target.phoneNormalized === value && target.phoneVerifiedAt;
      if (current) throw new HttpError(409, `This ${contactLabel(body.kind)} is already verified on the account.`, { code: 'ALREADY_VERIFIED' });
      await startCode(tx, { purpose: 'CONTACT_VERIFICATION', owner: { staffUserId: target.id }, kind: body.kind, destination: value, actorId: actor });
      await recordHistory(tx, { target: { staffUserId: target.id }, action: 'CONTACT_CORRECTED', actorId: actor, details: { kind: body.kind, value, verified: false } });
    });
    res.status(202).json({ status: 'CODE_SENT', message: `A code was sent to the new ${contactLabel(body.kind)}. It becomes active when the staff member enters it.` });
  }),
);
