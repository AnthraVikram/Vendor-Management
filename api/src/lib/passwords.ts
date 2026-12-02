import { randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import { HttpError } from './http';

const ROUNDS = process.env.NODE_ENV === 'test' ? 4 : 10;

// VM-001-FR-015 (research R-03): an unknown identifier is compared against this hash, made once at start-up with the
// same cost as a real password hash, so sign-in takes as long whether or not the account exists.
export const UNKNOWN_ACCOUNT_HASH = bcrypt.hashSync(randomBytes(24).toString('hex'), ROUNDS);

export function passwordProblem(password: string): string | null {
  if (password.length < 8) return 'Password must be at least 8 characters.';
  return null;
}

export function assertPassword(password: string): void {
  const problem = passwordProblem(password);
  if (problem) {
    throw new HttpError(400, 'Check the highlighted fields.', {
      fields: { password: problem },
    });
  }
}

export function hashPassword(password: string): Promise<string> {
  assertPassword(password);
  return bcrypt.hash(password, ROUNDS);
}

export function verifyPassword(password: string, hash: string): Promise<boolean> {
  return bcrypt.compare(password, hash);
}
