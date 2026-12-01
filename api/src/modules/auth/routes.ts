import { randomUUID } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Prisma, type StaffUser } from '@prisma/client';
import { Router, type Request } from 'express';
import { z } from 'zod';
import { prisma } from '../../db';
import { loadConfig } from '../../config';
import { stampCreate } from '../../lib/audit';
import { readCompletion, signCompletion } from '../../lib/completion-token';
import { CONTACT_MESSAGES, contactHolder, contactLabel, normaliseContact, parseIdentifier, type ContactKindName } from '../../lib/contacts';
import { checkDocumentContent } from '../../lib/document-content';
import { singleUpload } from '../../lib/files';
import { recordHistory } from '../../lib/history';
import { HttpError } from '../../lib/http';
import { assertPassword, hashPassword, UNKNOWN_ACCOUNT_HASH, verifyPassword } from '../../lib/passwords';
import { signInRefusal } from '../../lib/sign-in-message';
import { hasVerifiedContact } from '../../lib/staff-status';
import { throttles } from '../../lib/throttle';
import { asyncRoute } from '../async-route';
import { sessionCookie, sessionMode, signSession } from '../../middleware/session';
import { finishCode, openCode, resendCode, startCode, verifyCode } from './codes';

// VM-001 sign-in, invitations, recovery, profile, contacts and pictures (contracts/http-api.md).

const loginSchema = z.object({
  // Kept as `email` for compatibility; it accepts a verified email address or mobile number (note U5).
  email: z.string().trim().min(1),
  password: z.string().min(1),
});

const passwordSchema = z.object({ current_password: z.string().min(1), new_password: z.string() }).strict();
const contactCodeSchema = z.object({ contact: z.string().trim().min(1), code: z.string().trim().min(1) }).strict();
const contactOnlySchema = z.object({ contact: z.string().trim().min(1) }).strict();
const completeInvitationSchema = z.object({ completion: z.string().min(1), name: z.string().trim().min(1, 'Name is required.').max(120), password: z.string() }).strict();
const recoveryRequestSchema = z.object({ identifier: z.string().trim().min(1) }).strict();
const recoveryVerifySchema = z.object({ identifier: z.string().trim().min(1), code: z.string().trim().min(1) }).strict();
const recoveryCompleteSchema = z.object({ completion: z.string().min(1), new_password: z.string() }).strict();
const profileSchema = z.object({ name: z.string().trim().min(1, 'Name is required.').max(120) }).strict();
const contactRequestSchema = z.object({ kind: z.enum(['EMAIL', 'MOBILE']), value: z.string().optional() }).strict();
const codeSchema = z.object({ code: z.string().trim().min(1) }).strict();

// FR-010: one answer for every failed code, whatever the reason and whether or not the contact belongs to anyone.
const CODE_NOT_ACCEPTED =
  'That code is not valid. Codes expire after 5 minutes and can be tried 3 times; ask for a new one. If your invitation has expired, ask an Administrator to invite you again.';
const RECOVERY_SENT = 'If the details match a staff account, a code has been sent. You can ask for a new code every 2 minutes, up to 3 times.';
const INVITATION_SENT = 'If an invitation is waiting for this contact, a new code has been sent.';
const TOO_MANY = 'Too many attempts. Wait 15 minutes and try again.';
const MAX_PICTURE_BYTES = 2 * 1024 * 1024;
const PICTURE_TYPES = new Set(['image/jpeg', 'image/png']);

const secret = () => loadConfig().SESSION_SECRET;
const address = (req: Request) => req.ip ?? 'unknown';

function codeNotAccepted(): HttpError {
  return new HttpError(400, CODE_NOT_ACCEPTED, { code: 'CODE_NOT_ACCEPTED' });
}

function tooMany(): HttpError {
  return new HttpError(429, TOO_MANY, { code: 'TOO_MANY_ATTEMPTS' });
}

function passwordProblem(field: string, error: unknown): never {
  if (error instanceof HttpError && error.status === 400) {
    throw new HttpError(400, 'Check the highlighted fields.', { fields: { [field]: error.fields?.password ?? 'Choose a different password.' } });
  }
  throw error;
}

async function hashChecked(password: string, field: string): Promise<string> {
  try {
    assertPassword(password);
  } catch (error) {
    passwordProblem(field, error);
  }
  return hashPassword(password);
}

function picturesDirectory(): string {
  return path.resolve(loadConfig().FILE_STORAGE_DIR, 'profile-pictures');
}

function presentMe(user: StaffUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    created_at: user.createdAt.toISOString(),
    mode: sessionMode(user),
    contacts: {
      email: user.email,
      email_verified: user.emailVerifiedAt !== null,
      phone: user.phone,
      phone_verified: user.phoneVerifiedAt !== null,
    },
    contact_review_required: user.contactReviewRequired,
    picture_url: user.pictureStorageKey ? `/api/auth/picture/${user.id}` : null,
  };
}

// Sign-in may use a verified email or mobile; an account with no verified contact yet (existing staff, SET-14) may use
// its stored email only to reach contact verification (FR-011, AUD-15.2).
async function findForSignIn(identifier: string): Promise<StaffUser | null> {
  const parsed = parseIdentifier(identifier);
  if (!parsed) return null;
  if (parsed.kind === 'MOBILE') return prisma.staffUser.findFirst({ where: { phoneNormalized: parsed.value, phoneVerifiedAt: { not: null } } });
  const user = await prisma.staffUser.findUnique({ where: { email: parsed.value } });
  if (!user) return null;
  return user.emailVerifiedAt || !hasVerifiedContact(user) ? user : null;
}

// Recovery uses verified contacts only, and never a revoked account (FR-019, US-03 2).
async function findForRecovery(identifier: string): Promise<{ user: StaffUser; kind: ContactKindName; value: string } | null> {
  const parsed = parseIdentifier(identifier);
  if (!parsed) return null;
  const user =
    parsed.kind === 'EMAIL'
      ? await prisma.staffUser.findFirst({ where: { email: parsed.value, emailVerifiedAt: { not: null }, revokedAt: null } })
      : await prisma.staffUser.findFirst({ where: { phoneNormalized: parsed.value, phoneVerifiedAt: { not: null }, revokedAt: null } });
  return user ? { user, kind: parsed.kind, value: parsed.value } : null;
}

async function pendingInvitation(tx: Prisma.TransactionClient, contact: string) {
  const parsed = parseIdentifier(contact);
  if (!parsed) return null;
  return tx.staffInvitation.findFirst({ where: { contactValue: parsed.value, status: 'PENDING' } });
}

export const publicAuthRouter = Router();
export const authRouter = Router();

publicAuthRouter.post(
  '/login',
  asyncRoute(async (req, res) => {
    const body = loginSchema.parse(req.body);
    const identifier = body.email;
    const from = address(req);
    if (!throttles.signIn.allowed(identifier, from)) throw tooMany();
    const user = await findForSignIn(identifier);
    // FR-015: an unknown identifier is compared against a fixed hash of the same cost.
    const passwordOk = await verifyPassword(body.password, user?.passwordHash ?? UNKNOWN_ACCOUNT_HASH);
    if (!user || user.revokedAt || !passwordOk) {
      throttles.signIn.recordFailure(identifier, from);
      throw new HttpError(401, signInRefusal(!user ? 'unknown' : user.revokedAt ? 'revoked' : 'wrong-password'));
    }
    throttles.signIn.recordSuccess(identifier, from);
    const session = await prisma.session.create({
      data: { id: randomUUID(), staffUserId: user.id, expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000), ...stampCreate(user.id) },
    });
    res.setHeader('Set-Cookie', sessionCookie(signSession(session.id, secret())));
    res.json({ id: user.id, name: user.name, email: user.email, role: user.role, mode: sessionMode(user) });
  }),
);

// ---------- Invitations (US-01; analysis U2: identified by contact and code, no token column) ----------

publicAuthRouter.post(
  '/invitations/verify',
  asyncRoute(async (req, res) => {
    const body = contactCodeSchema.parse(req.body);
    const from = address(req);
    if (!throttles.codeAttempts.allowed(from)) throw tooMany();
    throttles.codeAttempts.record(from);
    const now = new Date();
    const completion = await prisma.$transaction(async (tx) => {
      const invitation = await pendingInvitation(tx, body.contact);
      if (!invitation || invitation.expiresAt <= now) return null;
      const challenge = await openCode(tx, { invitationId: invitation.id }, 'INVITATION');
      if (!challenge) return null;
      const result = await verifyCode(tx, challenge, body.code, now);
      return result === 'VERIFIED' ? signCompletion('INVITATION', challenge.id, secret(), now) : null;
    });
    if (!completion) throw codeNotAccepted();
    res.json({ completion });
  }),
);

publicAuthRouter.post(
  '/invitations/resend',
  asyncRoute(async (req, res) => {
    const body = contactOnlySchema.parse(req.body);
    const from = address(req);
    if (!throttles.invitationCode.allowed(body.contact, from)) throw tooMany();
    throttles.invitationCode.record(body.contact, from);
    const now = new Date();
    const outcome = await prisma.$transaction(async (tx) => {
      const invitation = await pendingInvitation(tx, body.contact);
      if (!invitation) return 'NONE' as const;
      if (invitation.expiresAt <= now) return 'EXPIRED' as const;
      const challenge = await openCode(tx, { invitationId: invitation.id }, 'INVITATION');
      if (!challenge) return 'NONE' as const;
      return resendCode(tx, challenge, now);
    });
    if (outcome === 'EXPIRED') {
      throw new HttpError(409, 'This invitation has expired. Ask an Administrator to invite you again.', { code: 'INVITATION_EXPIRED' });
    }
    if (outcome !== 'NONE' && !outcome.ok) {
      if (outcome.reason === 'COOLDOWN') {
        throw new HttpError(429, `Wait ${outcome.waitSeconds} seconds before asking for another code.`, { code: 'RESEND_COOLDOWN', extra: { wait_seconds: outcome.waitSeconds } });
      }
      throw new HttpError(409, 'No more codes can be sent for this invitation. Ask an Administrator for a fresh invitation.', { code: 'RESEND_LIMIT' });
    }
    res.status(202).json({ message: INVITATION_SENT });
  }),
);

publicAuthRouter.post(
  '/invitations/complete',
  asyncRoute(async (req, res) => {
    const body = completeInvitationSchema.parse(req.body);
    const passwordHash = await hashChecked(body.password, 'password');
    const challengeId = readCompletion(body.completion, 'INVITATION', secret());
    if (!challengeId) throw codeNotAccepted();
    const now = new Date();
    const account = await prisma.$transaction(async (tx) => {
      const challenge = await finishCode(tx, challengeId, 'INVITATION', now);
      if (!challenge?.invitationId) return null;
      await tx.$queryRaw`SELECT id FROM staff_invitations WHERE id = ${challenge.invitationId}::uuid FOR UPDATE`;
      const invitation = await tx.staffInvitation.findUnique({ where: { id: challenge.invitationId } });
      if (!invitation || invitation.status !== 'PENDING' || invitation.expiresAt <= now) return null;
      if (await contactHolder(tx, invitation.contactKind, invitation.contactValue)) return null;
      const id = randomUUID();
      // The account comes from the invitation, so the inviting Administrator is its creator; the invitee chose the
      // name and password (SET-21, SET-24) and verified the contact with the code (FR-009).
      const created = await tx.staffUser.create({
        data: {
          id,
          name: body.name,
          role: invitation.role,
          passwordHash,
          ...(invitation.contactKind === 'EMAIL'
            ? { email: invitation.contactValue, emailVerifiedAt: now }
            : { phone: invitation.contactValue, phoneNormalized: invitation.contactValue, phoneVerifiedAt: now }),
          createdById: invitation.createdById,
          updatedById: invitation.createdById,
        },
      });
      await tx.staffInvitation.update({ where: { id: invitation.id }, data: { status: 'ACCEPTED', staffUserId: id, updatedById: invitation.createdById } });
      await recordHistory(tx, {
        target: { staffUserId: id },
        action: 'ACTIVATED',
        actorId: id,
        details: { invitation_id: invitation.id, contact_kind: invitation.contactKind, contact_value: invitation.contactValue, role: invitation.role },
      });
      return created;
    });
    if (!account) throw codeNotAccepted();
    res.status(201).json({ id: account.id, name: account.name, role: account.role });
  }),
);

// ---------- Password recovery (US-03; FR-019 to FR-021). Every answer is the same whether or not an account matches ----------

publicAuthRouter.post(
  '/recovery',
  asyncRoute(async (req, res) => {
    const body = recoveryRequestSchema.parse(req.body);
    const from = address(req);
    if (!throttles.recovery.allowed(body.identifier, from)) throw tooMany();
    throttles.recovery.record(body.identifier, from);
    const found = await findForRecovery(body.identifier);
    if (found) {
      await prisma.$transaction((tx) =>
        startCode(tx, { purpose: 'RECOVERY', owner: { staffUserId: found.user.id }, kind: found.kind, destination: found.value, actorId: found.user.id }),
      );
    }
    res.status(202).json({ message: RECOVERY_SENT });
  }),
);

publicAuthRouter.post(
  '/recovery/resend',
  asyncRoute(async (req, res) => {
    const body = recoveryRequestSchema.parse(req.body);
    const from = address(req);
    if (!throttles.recovery.allowed(body.identifier, from)) throw tooMany();
    throttles.recovery.record(body.identifier, from);
    const found = await findForRecovery(body.identifier);
    if (found) {
      // Cooldown and the resend limit apply silently: telling them apart would show that the account exists.
      await prisma.$transaction(async (tx) => {
        const challenge = await openCode(tx, { staffUserId: found.user.id }, 'RECOVERY');
        if (challenge) await resendCode(tx, challenge);
      });
    }
    res.status(202).json({ message: RECOVERY_SENT });
  }),
);

publicAuthRouter.post(
  '/recovery/verify',
  asyncRoute(async (req, res) => {
    const body = recoveryVerifySchema.parse(req.body);
    const from = address(req);
    if (!throttles.codeAttempts.allowed(from)) throw tooMany();
    throttles.codeAttempts.record(from);
    const found = await findForRecovery(body.identifier);
    const completion = found
      ? await prisma.$transaction(async (tx) => {
          const challenge = await openCode(tx, { staffUserId: found.user.id }, 'RECOVERY');
          if (!challenge) return null;
          return (await verifyCode(tx, challenge, body.code)) === 'VERIFIED' ? signCompletion('RECOVERY', challenge.id, secret()) : null;
        })
      : null;
    if (!completion) throw codeNotAccepted();
    res.json({ completion });
  }),
);

publicAuthRouter.post(
  '/recovery/complete',
  asyncRoute(async (req, res) => {
    const body = recoveryCompleteSchema.parse(req.body);
    const passwordHash = await hashChecked(body.new_password, 'new_password');
    const challengeId = readCompletion(body.completion, 'RECOVERY', secret());
    if (!challengeId) throw codeNotAccepted();
    const done = await prisma.$transaction(async (tx) => {
      const challenge = await finishCode(tx, challengeId, 'RECOVERY');
      if (!challenge?.staffUserId) return false;
      const user = await tx.staffUser.findUnique({ where: { id: challenge.staffUserId } });
      if (!user || user.revokedAt) return false;
      // The forced-change mark (FR-072) is cleared only by a change made with the current password (FR-018).
      await tx.staffUser.update({ where: { id: user.id }, data: { passwordHash, updatedById: user.id } });
      // FR-021: a reset ends every session; the person signs in again.
      await tx.session.updateMany({ where: { staffUserId: user.id, revokedAt: null }, data: { revokedAt: new Date(), updatedById: user.id } });
      await recordHistory(tx, { target: { staffUserId: user.id }, action: 'PASSWORD_RESET', actorId: user.id, details: { by: 'RECOVERY' } });
      return true;
    });
    if (!done) throw codeNotAccepted();
    res.json({ status: 'password-reset' });
  }),
);

// ---------- Signed in ----------

authRouter.post(
  '/logout',
  asyncRoute(async (req, res) => {
    if (req.sessionId && req.staff) {
      await prisma.session.update({ where: { id: req.sessionId }, data: { revokedAt: new Date(), updatedById: req.staff.id } });
    }
    res.setHeader('Set-Cookie', sessionCookie('', true));
    res.json({ status: 'signed-out' });
  }),
);

authRouter.get(
  '/me',
  asyncRoute(async (req, res) => {
    const user = await prisma.staffUser.findUniqueOrThrow({ where: { id: req.staff!.id } });
    res.json(presentMe(user));
  }),
);

// FR-018: own change needs the current password; this session stays, every other one ends. It also clears the
// forced-change mark after an emergency reset (FR-072).
authRouter.post(
  '/password',
  asyncRoute(async (req, res) => {
    const body = passwordSchema.parse(req.body);
    const user = await prisma.staffUser.findUniqueOrThrow({ where: { id: req.staff!.id } });
    const ok = await verifyPassword(body.current_password, user.passwordHash);
    if (!ok) throw new HttpError(400, 'Check the highlighted fields.', { fields: { current_password: 'Current password is not valid.' } });
    const passwordHash = await hashChecked(body.new_password, 'new_password');
    await prisma.$transaction(async (tx) => {
      await tx.staffUser.update({ where: { id: user.id }, data: { passwordHash, mustChangePassword: false, updatedById: user.id } });
      await tx.session.updateMany({
        where: { staffUserId: user.id, revokedAt: null, id: { not: req.sessionId! } },
        data: { revokedAt: new Date(), updatedById: user.id },
      });
    });
    res.json({ status: 'password-changed' });
  }),
);

authRouter.patch(
  '/profile',
  asyncRoute(async (req, res) => {
    const body = profileSchema.parse(req.body);
    const user = await prisma.$transaction(async (tx) => {
      const before = await tx.staffUser.findUniqueOrThrow({ where: { id: req.staff!.id } });
      const saved = await tx.staffUser.update({ where: { id: before.id }, data: { name: body.name, updatedById: before.id } });
      if (before.name !== body.name) {
        await recordHistory(tx, { target: { staffUserId: before.id }, action: 'PROFILE_EDITED', actorId: before.id, changes: { name: { from: before.name, to: body.name } } });
      }
      return saved;
    });
    res.json(presentMe(user));
  }),
);

// ---------- Contacts (FR-028 to FR-031; AUD-15.3). Allowed while the verification gate applies ----------

authRouter.post(
  '/contacts',
  asyncRoute(async (req, res) => {
    const body = contactRequestSchema.parse(req.body);
    const user = await prisma.staffUser.findUniqueOrThrow({ where: { id: req.staff!.id } });
    const from = address(req);
    if (!throttles.contactCode.allowed(user.id, from)) throw tooMany();
    throttles.contactCode.record(user.id, from);
    // With no value, the code goes to the stored, still unverified contact (existing staff, AUD-15.3).
    const stored = body.kind === 'EMAIL' ? (user.emailVerifiedAt ? null : user.email) : user.phoneVerifiedAt ? null : user.phoneNormalized;
    const value = body.value === undefined ? stored : normaliseContact(body.kind, body.value);
    if (!value) {
      throw new HttpError(400, 'Check the highlighted fields.', {
        fields: { value: body.value === undefined ? `There is no unverified ${contactLabel(body.kind)} to verify. Enter one.` : CONTACT_MESSAGES[body.kind] },
      });
    }
    const alreadyVerified = body.kind === 'EMAIL' ? user.email === value && user.emailVerifiedAt : user.phoneNormalized === value && user.phoneVerifiedAt;
    if (alreadyVerified) throw new HttpError(409, `This ${contactLabel(body.kind)} is already verified.`, { code: 'ALREADY_VERIFIED' });
    await prisma.$transaction(async (tx) => {
      // FR-031: a contact held by another staff account is never verified here; shared contacts wait for an Administrator.
      if (await contactHolder(tx, body.kind, value, user.id)) {
        throw new HttpError(409, `This ${contactLabel(body.kind)} cannot be used for your account. Ask an Administrator.`, { code: 'CONTACT_UNAVAILABLE' });
      }
      await startCode(tx, { purpose: 'CONTACT_VERIFICATION', owner: { staffUserId: user.id }, kind: body.kind, destination: value, actorId: user.id });
      await recordHistory(tx, { target: { staffUserId: user.id }, action: 'CONTACT_ADDED', actorId: user.id, details: { kind: body.kind, value, verified: false } });
    });
    res.status(202).json({ status: 'CODE_SENT', message: `A code was sent to ${value}.` });
  }),
);

authRouter.post(
  '/contacts/verify',
  asyncRoute(async (req, res) => {
    const body = codeSchema.parse(req.body);
    const from = address(req);
    if (!throttles.codeAttempts.allowed(from)) throw tooMany();
    throttles.codeAttempts.record(from);
    const userId = req.staff!.id;
    const now = new Date();
    try {
      const user = await prisma.$transaction(async (tx) => {
        const challenge = await openCode(tx, { staffUserId: userId }, 'CONTACT_VERIFICATION');
        if (!challenge || (await verifyCode(tx, challenge, body.code, now)) !== 'VERIFIED') return null;
        const before = await tx.staffUser.findUniqueOrThrow({ where: { id: userId } });
        const kind = challenge.channel;
        // Only now does the contact change: the earlier verified contact stays until this one is verified (FR-030).
        const saved = await tx.staffUser.update({
          where: { id: userId },
          data:
            kind === 'EMAIL'
              ? { email: challenge.destination, emailVerifiedAt: now, contactReviewRequired: false, updatedById: userId }
              : { phone: challenge.destination, phoneNormalized: challenge.destination, phoneVerifiedAt: now, contactReviewRequired: false, updatedById: userId },
        });
        const field = kind === 'EMAIL' ? 'email' : 'phone';
        await recordHistory(tx, {
          target: { staffUserId: userId },
          action: 'CONTACT_VERIFIED',
          actorId: userId,
          changes: { [field]: { from: kind === 'EMAIL' ? before.email : before.phone, to: challenge.destination } },
          details: { kind },
        });
        return saved;
      });
      if (!user) throw new HttpError(400, 'That code is not valid. Codes expire after 5 minutes and can be tried 3 times; ask for a new one.', { code: 'CODE_NOT_ACCEPTED' });
      res.json(presentMe(user));
    } catch (error) {
      // Someone else verified the same contact first (FR-031; unique email or verified phone).
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new HttpError(409, 'This contact cannot be used for your account. Ask an Administrator.', { code: 'CONTACT_UNAVAILABLE' });
      }
      throw error;
    }
  }),
);

authRouter.post(
  '/contacts/resend',
  asyncRoute(async (req, res) => {
    const userId = req.staff!.id;
    const from = address(req);
    if (!throttles.contactCode.allowed(userId, from)) throw tooMany();
    throttles.contactCode.record(userId, from);
    const outcome = await prisma.$transaction(async (tx) => {
      const challenge = await openCode(tx, { staffUserId: userId }, 'CONTACT_VERIFICATION');
      return challenge ? resendCode(tx, challenge) : null;
    });
    if (!outcome) throw new HttpError(409, 'There is no code waiting. Ask for a new one.', { code: 'NO_CODE' });
    if (!outcome.ok) {
      if (outcome.reason === 'COOLDOWN') {
        throw new HttpError(429, `Wait ${outcome.waitSeconds} seconds before asking for another code.`, { code: 'RESEND_COOLDOWN', extra: { wait_seconds: outcome.waitSeconds } });
      }
      throw new HttpError(409, 'No more codes can be sent for this contact. Start again with a new request.', { code: 'RESEND_LIMIT' });
    }
    res.status(202).json({ status: 'CODE_SENT' });
  }),
);

// ---------- Profile picture (FR-032; research R-05) ----------

authRouter.put(
  '/picture',
  singleUpload('file', MAX_PICTURE_BYTES, '2 MB'),
  asyncRoute(async (req, res) => {
    const file = req.file;
    if (!file) throw new HttpError(400, 'Check the highlighted fields.', { fields: { file: 'Choose a picture to upload.' } });
    const { mediaType } = checkDocumentContent(file.originalname, file.buffer);
    if (!PICTURE_TYPES.has(mediaType)) throw new HttpError(400, 'Check the highlighted fields.', { fields: { file: 'The picture must be a JPG or PNG file.' } });
    const storageKey = randomUUID();
    fs.mkdirSync(picturesDirectory(), { recursive: true });
    fs.writeFileSync(path.join(picturesDirectory(), storageKey), file.buffer);
    const userId = req.staff!.id;
    const user = await prisma.$transaction(async (tx) => {
      const before = await tx.staffUser.findUniqueOrThrow({ where: { id: userId } });
      const saved = await tx.staffUser.update({ where: { id: userId }, data: { pictureStorageKey: storageKey, pictureMediaType: mediaType, updatedById: userId } });
      await recordHistory(tx, { target: { staffUserId: userId }, action: 'PROFILE_EDITED', actorId: userId, details: { picture: before.pictureStorageKey ? 'REPLACED' : 'ADDED' } });
      return saved;
    });
    res.json(presentMe(user));
  }),
);

// US-04 4 and VM-005-FR-040: a staff member may remove their own picture; the default avatar shows instead.
authRouter.delete(
  '/picture',
  asyncRoute(async (req, res) => {
    const userId = req.staff!.id;
    await prisma.$transaction(async (tx) => {
      const before = await tx.staffUser.findUniqueOrThrow({ where: { id: userId } });
      if (!before.pictureStorageKey) return;
      await tx.staffUser.update({ where: { id: userId }, data: { pictureStorageKey: null, pictureMediaType: null, updatedById: userId } });
      await recordHistory(tx, { target: { staffUserId: userId }, action: 'PROFILE_EDITED', actorId: userId, details: { picture: 'REMOVED' } });
    });
    res.status(204).end();
  }),
);

// Read by any signed-in staff member, never publicly (technical recommendation in contracts/http-api.md).
authRouter.get(
  '/picture/:staffId',
  asyncRoute(async (req, res, next) => {
    const staffId = z.string().uuid().safeParse(req.params.staffId);
    const user = staffId.success ? await prisma.staffUser.findUnique({ where: { id: staffId.data }, select: { pictureStorageKey: true, pictureMediaType: true } }) : null;
    if (!user?.pictureStorageKey || !user.pictureMediaType) throw new HttpError(404, 'No picture.');
    res.setHeader('Content-Type', user.pictureMediaType);
    res.setHeader('Cache-Control', 'private, no-cache');
    res.sendFile(user.pictureStorageKey, { root: picturesDirectory() }, (error) => {
      if (error && !res.headersSent) next(new HttpError(404, 'No picture.'));
    });
  }),
);
