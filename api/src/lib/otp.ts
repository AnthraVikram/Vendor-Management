import { createHmac, randomInt, timingSafeEqual } from 'node:crypto';

// One-time code rules for invitations, contact verification and password recovery (VM-001-FR-004 to FR-008,
// FR-020; research R-02). Pure functions over one challenge's state; the caller stores the state. The plain code is
// returned once, for delivery, and is never part of the state.

export const OTP_RULES = {
  validForMs: 5 * 60_000,
  maxWrongAttempts: 3,
  maxSends: 4, // the first code plus 3 resends
  resendCooldownMs: 2 * 60_000,
} as const;

export type OtpState = {
  codeHmac: string;
  expiresAt: Date;
  wrongAttempts: number;
  sendCount: number;
  lastSentAt: Date;
  consumedAt: Date | null;
  invalidatedAt: Date | null;
};

export type VerifyResult = 'VERIFIED' | 'WRONG' | 'BLOCKED' | 'EXPIRED' | 'USED' | 'INVALIDATED';
export type ResendCheck = { ok: true } | { ok: false; reason: 'COOLDOWN'; waitSeconds: number } | { ok: false; reason: 'RESEND_LIMIT' | 'USED' | 'INVALIDATED' };

export function generateCode(): string {
  return String(randomInt(0, 1_000_000)).padStart(6, '0');
}

export function hashCode(code: string, secret: string): string {
  return createHmac('sha256', secret).update(code).digest('hex');
}

function fresh(now: Date, secret: string): { code: string; codeHmac: string; expiresAt: Date } {
  const code = generateCode();
  return { code, codeHmac: hashCode(code, secret), expiresAt: new Date(now.getTime() + OTP_RULES.validForMs) };
}

export function issue(now: Date, secret: string): { code: string; state: OtpState } {
  const { code, codeHmac, expiresAt } = fresh(now, secret);
  return { code, state: { codeHmac, expiresAt, wrongAttempts: 0, sendCount: 1, lastSentAt: now, consumedAt: null, invalidatedAt: null } };
}

export function checkResend(state: OtpState, now: Date): ResendCheck {
  if (state.invalidatedAt) return { ok: false, reason: 'INVALIDATED' };
  if (state.consumedAt) return { ok: false, reason: 'USED' };
  if (state.sendCount >= OTP_RULES.maxSends) return { ok: false, reason: 'RESEND_LIMIT' };
  const waitMs = state.lastSentAt.getTime() + OTP_RULES.resendCooldownMs - now.getTime();
  if (waitMs > 0) return { ok: false, reason: 'COOLDOWN', waitSeconds: Math.ceil(waitMs / 1000) };
  return { ok: true };
}

// A resent code replaces the previous one: the old code stops matching, and expiry and attempts start again.
export function resend(state: OtpState, now: Date, secret: string): { code: string; state: OtpState } {
  const check = checkResend(state, now);
  if (!check.ok) throw new Error(`Resend not allowed: ${check.reason}`);
  const { code, codeHmac, expiresAt } = fresh(now, secret);
  return { code, state: { ...state, codeHmac, expiresAt, wrongAttempts: 0, sendCount: state.sendCount + 1, lastSentAt: now } };
}

export function invalidate(state: OtpState, now: Date): OtpState {
  return state.invalidatedAt ? state : { ...state, invalidatedAt: now };
}

export function verify(state: OtpState, code: string, now: Date, secret: string): { result: VerifyResult; state: OtpState } {
  if (state.invalidatedAt) return { result: 'INVALIDATED', state };
  if (state.consumedAt) return { result: 'USED', state };
  if (now.getTime() >= state.expiresAt.getTime()) return { result: 'EXPIRED', state };
  if (state.wrongAttempts >= OTP_RULES.maxWrongAttempts) return { result: 'BLOCKED', state };
  const given = Buffer.from(hashCode(code, secret), 'hex');
  const stored = Buffer.from(state.codeHmac, 'hex');
  if (given.length === stored.length && timingSafeEqual(given, stored)) {
    return { result: 'VERIFIED', state: { ...state, consumedAt: now } };
  }
  const wrongAttempts = state.wrongAttempts + 1;
  return { result: wrongAttempts >= OTP_RULES.maxWrongAttempts ? 'BLOCKED' : 'WRONG', state: { ...state, wrongAttempts } };
}
