import bcrypt from 'bcrypt';
import { describe, expect, it } from 'vitest';
import { hashPassword, UNKNOWN_ACCOUNT_HASH } from '../../src/lib/passwords';

// VM-001-FR-015, research R-03 step 1: the deterministic timing check. An unknown identifier is compared against a
// fixed hash made once at start-up, at the same bcrypt cost as a real password hash.
describe('timing-safe sign-in hash', () => {
  it('uses the same bcrypt cost as a real password hash', async () => {
    expect(bcrypt.getRounds(UNKNOWN_ACCOUNT_HASH)).toBe(bcrypt.getRounds(await hashPassword('a-real-password')));
  });

  it('is made once, not per request', async () => {
    const again = await import('../../src/lib/passwords');
    expect(again.UNKNOWN_ACCOUNT_HASH).toBe(UNKNOWN_ACCOUNT_HASH);
  });

  it('never matches a real password', async () => {
    for (const guess of ['password1', '', 'not-a-real-password']) expect(await bcrypt.compare(guess, UNKNOWN_ACCOUNT_HASH)).toBe(false);
  });
});
