import { describe, expect, it } from 'vitest';
import { checkResend, generateCode, hashCode, invalidate, issue, OTP_RULES, resend, verify } from '../../src/lib/otp';

// VM-001 one-time code rules (FR-004 to FR-008, FR-020; research R-02). Pure rules; storage comes with T003.
const SECRET = 'test-secret-value-1234';
const T0 = new Date('2026-12-02T10:00:00Z');
const at = (ms: number) => new Date(T0.getTime() + ms);
const MINUTE = 60_000;

describe('one-time codes', () => {
  it('uses the approved limits', () => {
    expect(OTP_RULES).toEqual({ validForMs: 5 * MINUTE, maxWrongAttempts: 3, maxSends: 4, resendCooldownMs: 2 * MINUTE });
  });

  it('generates 6-digit codes, keeping leading zeros', () => {
    for (let i = 0; i < 200; i += 1) expect(generateCode()).toMatch(/^\d{6}$/);
  });

  it('stores only an HMAC of the code, never the code itself', () => {
    const { code, state } = issue(T0, SECRET);
    expect(state.codeHmac).toBe(hashCode(code, SECRET));
    expect(state.codeHmac).not.toContain(code);
    expect(JSON.stringify(state)).not.toContain(`"${code}"`);
    expect(hashCode(code, 'another-secret-value')).not.toBe(state.codeHmac);
  });

  it('accepts the right code within 5 minutes, once', () => {
    const { code, state } = issue(T0, SECRET);
    const first = verify(state, code, at(5 * MINUTE - 1), SECRET);
    expect(first.result).toBe('VERIFIED');
    expect(first.state.consumedAt).toEqual(at(5 * MINUTE - 1));
    expect(verify(first.state, code, at(5 * MINUTE - 1), SECRET).result).toBe('USED');
  });

  it('refuses a code at or after 5 minutes', () => {
    const { code, state } = issue(T0, SECRET);
    expect(verify(state, code, at(5 * MINUTE), SECRET).result).toBe('EXPIRED');
  });

  it('blocks the code on the third wrong attempt, and then refuses even the right code', () => {
    const { code, state } = issue(T0, SECRET);
    const wrong = code === '000000' ? '111111' : '000000';
    const one = verify(state, wrong, at(1000), SECRET);
    expect(one.result).toBe('WRONG');
    const two = verify(one.state, wrong, at(2000), SECRET);
    expect(two.result).toBe('WRONG');
    const three = verify(two.state, wrong, at(3000), SECRET);
    expect(three.result).toBe('BLOCKED');
    expect(three.state.wrongAttempts).toBe(3);
    expect(verify(three.state, code, at(4000), SECRET).result).toBe('BLOCKED');
  });

  it('refuses a resend within 2 minutes and says how long to wait', () => {
    const { state } = issue(T0, SECRET);
    expect(checkResend(state, at(30_000))).toEqual({ ok: false, reason: 'COOLDOWN', waitSeconds: 90 });
    expect(checkResend(state, at(2 * MINUTE))).toEqual({ ok: true });
  });

  it('allows 3 resends after the first code and refuses the fourth', () => {
    let { state } = issue(T0, SECRET);
    for (let n = 1; n <= 3; n += 1) {
      const now = at(n * 2 * MINUTE);
      expect(checkResend(state, now)).toEqual({ ok: true });
      state = resend(state, now, SECRET).state;
      expect(state.sendCount).toBe(n + 1);
    }
    expect(checkResend(state, at(10 * MINUTE))).toEqual({ ok: false, reason: 'RESEND_LIMIT' });
    expect(() => resend(state, at(10 * MINUTE), SECRET)).toThrow();
  });

  it('makes a resent code replace the old one, with fresh expiry and attempts', () => {
    const first = issue(T0, SECRET);
    const wrong = first.code === '000000' ? '111111' : '000000';
    const blocked = [1, 2, 3].reduce((state) => verify(state, wrong, at(1000), SECRET).state, first.state);
    const second = resend(blocked, at(2 * MINUTE), SECRET);
    expect(second.state.wrongAttempts).toBe(0);
    expect(second.state.expiresAt).toEqual(at(7 * MINUTE));
    if (second.code !== first.code) expect(verify(second.state, first.code, at(3 * MINUTE), SECRET).result).toBe('WRONG');
    expect(verify(second.state, second.code, at(3 * MINUTE), SECRET).result).toBe('VERIFIED');
  });

  it('refuses every code once invalidated, for example by a fresh invitation', () => {
    const { code, state } = issue(T0, SECRET);
    const gone = invalidate(state, at(1000));
    expect(verify(gone, code, at(2000), SECRET).result).toBe('INVALIDATED');
    expect(checkResend(gone, at(5 * MINUTE))).toEqual({ ok: false, reason: 'INVALIDATED' });
  });

  it('refuses a resend after the code was used', () => {
    const { code, state } = issue(T0, SECRET);
    const used = verify(state, code, at(1000), SECRET).state;
    expect(checkResend(used, at(5 * MINUTE))).toEqual({ ok: false, reason: 'USED' });
  });

  it('never changes the state it is given', () => {
    const { code, state } = issue(T0, SECRET);
    const copy = structuredClone(state);
    verify(state, code, at(1000), SECRET);
    verify(state, '999999', at(1000), SECRET);
    resend(state, at(2 * MINUTE), SECRET);
    invalidate(state, at(1000));
    expect(state).toEqual(copy);
  });
});
