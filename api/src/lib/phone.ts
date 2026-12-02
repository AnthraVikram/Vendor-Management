// One phone rule for the vendor form and the import (FR-030).

export function phoneKey(text: string | null | undefined): string {
  return (text ?? '').replace(/[\s-]/g, '');
}

// Staff phone key for verified-contact uniqueness and sign-in (VM-001-FR-031; verification.md note U6): a 10-digit
// number gets +91; a number written with + keeps its country code (8 to 15 digits, +91 needing 10 national digits).
// Anything else returns null, and the caller flags it for review instead of guessing. Vendors keep phoneKey above.
export function staffPhoneKey(text: string | null | undefined): string | null {
  const compact = (text ?? '').replace(/[\s.\-()]/g, '');
  if (/^\d{10}$/.test(compact)) return `+91${compact}`;
  const international = /^\+(\d{8,15})$/.exec(compact);
  if (!international) return null;
  const digits = international[1];
  if (digits.startsWith('91') && digits.length !== 12) return null;
  return `+${digits}`;
}

type PhoneHolder = { phone?: string | null; alternatePhone?: string | null };

export function phoneMatches<T extends PhoneHolder & { id: string; name: string }>(
  candidate: PhoneHolder,
  others: T[],
): { id: string; name: string }[] {
  const keys = [phoneKey(candidate.phone), phoneKey(candidate.alternatePhone)].filter((key) => key !== '');
  if (keys.length === 0) return [];
  return others
    .filter((other) => [phoneKey(other.phone), phoneKey(other.alternatePhone)].some((key) => key !== '' && keys.includes(key)))
    .map(({ id, name }) => ({ id, name }));
}
