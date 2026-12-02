import type { OtpChallenge, OtpPurpose, Prisma } from '@prisma/client';
import { loadConfig } from '../../config';
import { channelFor, type ContactKindName } from '../../lib/contacts';
import { deliver } from '../../lib/delivery';
import { checkResend, issue, resend, verify, type OtpState, type ResendCheck, type VerifyResult } from '../../lib/otp';

// Stored one-time code challenges (research R-02) for invitations, contact verification and recovery. The rules are in
// lib/otp.ts; this file keeps their state in otp_challenges under a row lock. The audit columns name the inviting
// Administrator for invitation codes and the account itself otherwise (data-model.md, OtpChallenge).

export type CodeOwner = { invitationId: string } | { staffUserId: string };

const secret = () => loadConfig().SESSION_SECRET;

function stateOf(row: OtpChallenge): OtpState {
  return {
    codeHmac: row.codeHmac,
    expiresAt: row.expiresAt,
    wrongAttempts: row.wrongAttempts,
    sendCount: row.sendCount,
    lastSentAt: row.lastSentAt,
    consumedAt: row.consumedAt,
    invalidatedAt: row.invalidatedAt,
  };
}

// A newer code for the same owner and purpose invalidates the older ones (FR-004).
export async function invalidateCodes(tx: Prisma.TransactionClient, owner: CodeOwner, purpose: OtpPurpose | null, actorId: string, now = new Date()) {
  await tx.otpChallenge.updateMany({
    where: { ...owner, ...(purpose ? { purpose } : {}), invalidatedAt: null },
    data: { invalidatedAt: now, updatedById: actorId },
  });
}

export async function startCode(
  tx: Prisma.TransactionClient,
  input: { purpose: OtpPurpose; owner: CodeOwner; kind: ContactKindName; destination: string; actorId: string },
  now = new Date(),
): Promise<OtpChallenge> {
  await invalidateCodes(tx, input.owner, input.purpose, input.actorId, now);
  const { code, state } = issue(now, secret());
  const row = await tx.otpChallenge.create({
    data: {
      purpose: input.purpose,
      ...input.owner,
      channel: input.kind,
      destination: input.destination,
      codeHmac: state.codeHmac,
      expiresAt: state.expiresAt,
      wrongAttempts: state.wrongAttempts,
      sendCount: state.sendCount,
      lastSentAt: state.lastSentAt,
      createdById: input.actorId,
      updatedById: input.actorId,
    },
  });
  // Inside the transaction: if delivery fails, the challenge is not kept.
  await deliver({ channel: channelFor(input.kind), to: input.destination, purpose: input.purpose, code });
  return row;
}

// The live challenge for this owner and purpose, locked for the rest of the transaction, or null.
export async function openCode(tx: Prisma.TransactionClient, owner: CodeOwner, purpose: OtpPurpose): Promise<OtpChallenge | null> {
  const latest = await tx.otpChallenge.findFirst({
    where: { ...owner, purpose, invalidatedAt: null },
    orderBy: { createdAt: 'desc' },
    select: { id: true },
  });
  if (!latest) return null;
  await tx.$queryRaw`SELECT id FROM otp_challenges WHERE id = ${latest.id}::uuid FOR UPDATE`;
  return tx.otpChallenge.findUnique({ where: { id: latest.id } });
}

export async function resendCode(tx: Prisma.TransactionClient, row: OtpChallenge, now = new Date()): Promise<ResendCheck> {
  const check = checkResend(stateOf(row), now);
  if (!check.ok) return check;
  const next = resend(stateOf(row), now, secret());
  await tx.otpChallenge.update({
    where: { id: row.id },
    data: { codeHmac: next.state.codeHmac, expiresAt: next.state.expiresAt, wrongAttempts: 0, sendCount: next.state.sendCount, lastSentAt: now, updatedById: row.createdById },
  });
  await deliver({ channel: channelFor(row.channel), to: row.destination, purpose: row.purpose, code: next.code });
  return check;
}

export async function verifyCode(tx: Prisma.TransactionClient, row: OtpChallenge, code: string, now = new Date()): Promise<VerifyResult> {
  const outcome = verify(stateOf(row), code.trim(), now, secret());
  if (outcome.result === 'VERIFIED' || outcome.result === 'WRONG' || outcome.result === 'BLOCKED') {
    await tx.otpChallenge.update({
      where: { id: row.id },
      data: { wrongAttempts: outcome.state.wrongAttempts, consumedAt: outcome.state.consumedAt, updatedById: row.createdById },
    });
  }
  return outcome.result;
}

// Completing the step after a correct code uses the challenge up, so its completion token works once (U2).
export async function finishCode(tx: Prisma.TransactionClient, challengeId: string, purpose: OtpPurpose, now = new Date()): Promise<OtpChallenge | null> {
  await tx.$queryRaw`SELECT id FROM otp_challenges WHERE id = ${challengeId}::uuid FOR UPDATE`;
  const row = await tx.otpChallenge.findUnique({ where: { id: challengeId } });
  if (!row || row.purpose !== purpose || !row.consumedAt || row.invalidatedAt) return null;
  await tx.otpChallenge.update({ where: { id: row.id }, data: { invalidatedAt: now, updatedById: row.createdById } });
  return row;
}
