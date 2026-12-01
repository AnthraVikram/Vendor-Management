import { z } from 'zod';
import type { Prisma } from '@prisma/client';
import { staffPhoneKey } from './phone';

// VM-001 staff contacts (FR-025 to FR-031): emails are lower case; mobiles use staffPhoneKey (note U6).
export type ContactKindName = 'EMAIL' | 'MOBILE';

const emailSchema = z.string().email();

export function normaliseEmail(text: string): string | null {
  const value = text.trim().toLowerCase();
  return emailSchema.safeParse(value).success ? value : null;
}

export function normaliseContact(kind: ContactKindName, text: string): string | null {
  return kind === 'EMAIL' ? normaliseEmail(text) : staffPhoneKey(text);
}

// A sign-in or recovery identifier is an email when it has an @, otherwise a mobile number (note U5).
export function parseIdentifier(text: string): { kind: ContactKindName; value: string } | null {
  const kind: ContactKindName = text.includes('@') ? 'EMAIL' : 'MOBILE';
  const value = normaliseContact(kind, text);
  return value ? { kind, value } : null;
}

export function channelFor(kind: ContactKindName): 'EMAIL' | 'SMS' {
  return kind === 'EMAIL' ? 'EMAIL' : 'SMS';
}

export const CONTACT_MESSAGES: Record<ContactKindName, string> = {
  EMAIL: 'Enter a valid email address.',
  MOBILE: 'Enter a 10-digit mobile number, or the number with its country code.',
};

// Any staff account, active, unverified or revoked, other than `except`, that holds this contact (PO-8, FR-031,
// AUD-15.5). Checking for another holder, not the first one found, matters when several accounts share a phone.
export function contactHolder(tx: Prisma.TransactionClient, kind: ContactKindName, value: string, except?: string) {
  return tx.staffUser.findFirst({
    where: { ...(kind === 'EMAIL' ? { email: value } : { phoneNormalized: value }), ...(except ? { id: { not: except } } : {}) },
    select: { id: true },
  });
}

export function contactLabel(kind: ContactKindName): string {
  return kind === 'EMAIL' ? 'email address' : 'mobile number';
}
