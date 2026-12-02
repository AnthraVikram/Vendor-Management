import { randomBytes } from 'node:crypto';
import type { PrismaClient, StaffUser } from '@prisma/client';
import { startCode } from '../modules/auth/codes';
import { CONTACT_MESSAGES, contactHolder, normaliseContact, type ContactKindName } from './contacts';
import { recordEmergencyHistory } from './history';
import { hashPassword } from './passwords';

// VM-001 emergency recovery (section 15.1; DEC-24(a), DEC-25.4, DEC-26, DEC-27, SET-20), used only by the operator
// script api/scripts/emergency-reset.ts, outside normal sign-in. It adds no role, permission or sign-in method.
// The custodian's approval and the identity evidence go in the Emergency Account Recovery Register, kept outside the
// application; here only the event, the custodian named as authorising it, and the reason are recorded.
//
// Attribution: the history entry is under the system actor ICON Emergency Recovery. The changed rows' updated_by
// columns must name a staff account, so they are left as they were rather than naming someone who did not act.

type Request = { account: string; reason: string; authorisedBy: string };

async function administrator(prisma: PrismaClient, request: Request): Promise<StaffUser> {
  if (!request.reason.trim()) throw new Error('A reason is required.');
  if (!request.authorisedBy.trim()) throw new Error('The authorising recovery custodian is required.');
  const key = request.account.trim();
  const user = /^[0-9a-f-]{36}$/i.test(key)
    ? await prisma.staffUser.findUnique({ where: { id: key } })
    : await prisma.staffUser.findUnique({ where: { email: key.toLowerCase() } });
  if (!user) throw new Error('No staff account matches that account.');
  if (user.role !== 'ADMINISTRATOR') throw new Error('The emergency procedure is only for an Administrator account.');
  if (user.revokedAt) throw new Error('This account is revoked; restore it first through a normal Administrator.');
  return user;
}

export async function emergencyPasswordReset(prisma: PrismaClient, request: Request): Promise<{ temporaryPassword: string }> {
  const user = await administrator(prisma, request);
  const temporaryPassword = randomBytes(12).toString('base64url');
  const passwordHash = await hashPassword(temporaryPassword);
  await prisma.$transaction(async (tx) => {
    // FR-072: the temporary password must be changed at the next sign-in; every session ends (FR-016, FR-021).
    await tx.staffUser.update({ where: { id: user.id }, data: { passwordHash, mustChangePassword: true } });
    await tx.session.updateMany({ where: { staffUserId: user.id, revokedAt: null }, data: { revokedAt: new Date() } });
    await recordEmergencyHistory(tx, { staffUserId: user.id, action: 'EMERGENCY_PASSWORD_RESET', authorisedBy: request.authorisedBy.trim(), reason: request.reason.trim() });
  });
  return { temporaryPassword };
}

export async function emergencyContactCorrection(prisma: PrismaClient, request: Request & { kind: ContactKindName; value: string }): Promise<void> {
  const user = await administrator(prisma, request);
  const value = normaliseContact(request.kind, request.value);
  if (!value) throw new Error(CONTACT_MESSAGES[request.kind]);
  await prisma.$transaction(async (tx) => {
    if (await contactHolder(tx, request.kind, value, user.id)) throw new Error('This contact belongs to another staff account.');
    // The new contact stays unverified until the Administrator enters the code sent to it (DEC-24(a)). The code
    // challenge names the account itself, as every contact-verification challenge does (data-model.md, OtpChallenge).
    await startCode(tx, { purpose: 'CONTACT_VERIFICATION', owner: { staffUserId: user.id }, kind: request.kind, destination: value, actorId: user.id });
    await recordEmergencyHistory(tx, { staffUserId: user.id, action: 'EMERGENCY_CONTACT_CORRECTION', authorisedBy: request.authorisedBy.trim(), reason: request.reason.trim() });
  });
}
