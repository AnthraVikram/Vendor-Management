import { beforeEach, describe, expect, it } from 'vitest';
import { createAddressThrottle, createRequestThrottle, createSignInThrottle, resetThrottlesForTests, throttles, THROTTLE_LIMITS } from '../../src/lib/throttle';

// VM-001 abuse protection (FR-014, FR-070; research R-03; ASM-01, ASM-03).
const T0 = new Date('2026-12-02T10:00:00Z').getTime();
const at = (ms: number) => new Date(T0 + ms);
const MINUTE = 60_000;

describe('throttle limits', () => {
  it('uses the baseline limits', () => {
    expect(THROTTLE_LIMITS).toEqual({ windowMs: 15 * MINUTE, perIdentifier: 10, perAddress: 50 });
  });
});

describe('sign-in throttle', () => {
  let signIn: ReturnType<typeof createSignInThrottle>;
  beforeEach(() => {
    signIn = createSignInThrottle();
  });

  it('refuses the 11th attempt after 10 failures for one identifier and address within 15 minutes', () => {
    for (let i = 0; i < 10; i += 1) {
      expect(signIn.allowed('asha@example.com', '10.0.0.1', at(i))).toBe(true);
      signIn.recordFailure('asha@example.com', '10.0.0.1', at(i));
    }
    expect(signIn.allowed('asha@example.com', '10.0.0.1', at(11))).toBe(false);
    expect(signIn.allowed('asha@example.com', '10.0.0.2', at(11))).toBe(true);
    expect(signIn.allowed('omar@example.com', '10.0.0.1', at(11))).toBe(true);
  });

  it('treats identifiers without regard to case or surrounding spaces', () => {
    for (let i = 0; i < 10; i += 1) signIn.recordFailure(i % 2 ? 'Asha@Example.com' : ' asha@example.com ', '10.0.0.1', at(i));
    expect(signIn.allowed('ASHA@EXAMPLE.COM', '10.0.0.1', at(20))).toBe(false);
  });

  it('refuses any identifier from an address after 50 failures from it', () => {
    for (let i = 0; i < 50; i += 1) signIn.recordFailure(`person${i}@example.com`, '10.0.0.9', at(i));
    expect(signIn.allowed('new@example.com', '10.0.0.9', at(60))).toBe(false);
    expect(signIn.allowed('new@example.com', '10.0.0.8', at(60))).toBe(true);
  });

  it('allows attempts again once the failures are older than 15 minutes', () => {
    for (let i = 0; i < 10; i += 1) signIn.recordFailure('asha@example.com', '10.0.0.1', at(i));
    expect(signIn.allowed('asha@example.com', '10.0.0.1', at(15 * MINUTE - 1))).toBe(false);
    expect(signIn.allowed('asha@example.com', '10.0.0.1', at(15 * MINUTE + 9))).toBe(true);
  });

  it('clears the failures for that identifier and address on a successful sign-in, but not the address-wide count', () => {
    for (let i = 0; i < 9; i += 1) signIn.recordFailure('asha@example.com', '10.0.0.1', at(i));
    signIn.recordSuccess('asha@example.com', '10.0.0.1');
    for (let i = 0; i < 9; i += 1) signIn.recordFailure('asha@example.com', '10.0.0.1', at(100 + i));
    expect(signIn.allowed('asha@example.com', '10.0.0.1', at(200))).toBe(true);
    for (let i = 0; i < 32; i += 1) signIn.recordFailure(`other${i}@example.com`, '10.0.0.1', at(300 + i));
    expect(signIn.allowed('fresh@example.com', '10.0.0.1', at(400))).toBe(false);
  });
});

describe('recovery and invitation-code request throttle', () => {
  it('refuses the 11th request for one identifier from any address, and the 51st from one address', () => {
    const requests = createRequestThrottle();
    for (let i = 0; i < 10; i += 1) {
      expect(requests.allowed('+919000000001', `10.0.1.${i}`, at(i))).toBe(true);
      requests.record('+919000000001', `10.0.1.${i}`, at(i));
    }
    expect(requests.allowed('+919000000001', '10.0.1.99', at(20))).toBe(false);

    const fromOne = createRequestThrottle();
    for (let i = 0; i < 50; i += 1) fromOne.record(`person${i}@example.com`, '10.0.2.1', at(i));
    expect(fromOne.allowed('someone@example.com', '10.0.2.1', at(60))).toBe(false);
  });
});

describe('code verification and resend throttle', () => {
  it('refuses the 51st attempt from one address within 15 minutes', () => {
    const codes = createAddressThrottle();
    for (let i = 0; i < 50; i += 1) {
      expect(codes.allowed('10.0.3.1', at(i))).toBe(true);
      codes.record('10.0.3.1', at(i));
    }
    expect(codes.allowed('10.0.3.1', at(60))).toBe(false);
    expect(codes.allowed('10.0.3.2', at(60))).toBe(true);
    expect(codes.allowed('10.0.3.1', at(15 * MINUTE + 50))).toBe(true);
  });
});

describe('shared throttles', () => {
  it('keeps sign-in, recovery, invitation-code and code-attempt counts separate, and resets them for tests', () => {
    for (let i = 0; i < 10; i += 1) throttles.signIn.recordFailure('asha@example.com', '10.0.4.1', at(i));
    expect(throttles.signIn.allowed('asha@example.com', '10.0.4.1', at(20))).toBe(false);
    expect(throttles.recovery.allowed('asha@example.com', '10.0.4.1', at(20))).toBe(true);
    expect(throttles.invitationCode.allowed('asha@example.com', '10.0.4.1', at(20))).toBe(true);
    expect(throttles.codeAttempts.allowed('10.0.4.1', at(20))).toBe(true);
    resetThrottlesForTests();
    expect(throttles.signIn.allowed('asha@example.com', '10.0.4.1', at(20))).toBe(true);
  });
});
