import { createHmac, timingSafeEqual } from 'node:crypto';

// After a correct invitation or recovery code, the next step (setting a password) carries this short-lived signed
// token naming the consumed code challenge. Nothing is stored for it (analysis U2: no invitation-token column); the
// challenge itself makes it single use, because completing invalidates the challenge.
export type CompletionPurpose = 'INVITATION' | 'RECOVERY';

const VALID_MS = 15 * 60_000;

function mac(body: string, secret: string): string {
  return createHmac('sha256', secret).update(`completion:${body}`).digest('base64url');
}

export function signCompletion(purpose: CompletionPurpose, challengeId: string, secret: string, now = new Date()): string {
  const body = `${purpose}.${challengeId}.${now.getTime() + VALID_MS}`;
  return `${body}.${mac(body, secret)}`;
}

export function readCompletion(token: string, purpose: CompletionPurpose, secret: string, now = new Date()): string | null {
  const parts = token.split('.');
  if (parts.length !== 4) return null;
  const [kind, challengeId, expires, signature] = parts;
  const body = `${kind}.${challengeId}.${expires}`;
  const expected = Buffer.from(mac(body, secret));
  const given = Buffer.from(signature);
  if (expected.length !== given.length || !timingSafeEqual(expected, given)) return null;
  if (kind !== purpose || !(Number(expires) > now.getTime())) return null;
  return challengeId;
}
