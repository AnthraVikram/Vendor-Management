// Server-side abuse protection for sign-in, recovery, invitation codes and code attempts (VM-001-FR-014, FR-070;
// research R-03; ASM-01). Counts are 15-minute sliding windows kept in memory.
// shortcut: in-memory counts reset on restart and are per process (ASM-03); move them to the database if the pilot runs more than one process.

export const THROTTLE_LIMITS = { windowMs: 15 * 60_000, perIdentifier: 10, perAddress: 50 };

type Limits = typeof THROTTLE_LIMITS;

const SWEEP_ABOVE_KEYS = 10_000;

class SlidingWindow {
  private readonly hits = new Map<string, number[]>();

  constructor(private readonly windowMs: number) {}

  private recent(key: string, now: number): number[] {
    const kept = (this.hits.get(key) ?? []).filter((time) => time > now - this.windowMs);
    if (kept.length > 0) this.hits.set(key, kept);
    else this.hits.delete(key);
    return kept;
  }

  count(key: string, now: number): number {
    return this.recent(key, now).length;
  }

  add(key: string, now: number): void {
    this.hits.set(key, [...this.recent(key, now), now]);
    // Many one-off keys (for example sprayed identifiers) would otherwise stay in memory.
    if (this.hits.size > SWEEP_ABOVE_KEYS) for (const stale of [...this.hits.keys()]) this.recent(stale, now);
  }

  clear(key: string): void {
    this.hits.delete(key);
  }

  clearAll(): void {
    this.hits.clear();
  }
}

const identity = (identifier: string) => identifier.trim().toLowerCase();
const pair = (identifier: string, address: string) => `${identity(identifier)}\u0000${address}`;

// Failed sign-ins: 10 per identifier and address, 50 per address. Success clears only that identifier and address.
export function createSignInThrottle(limits: Limits = THROTTLE_LIMITS) {
  const byPair = new SlidingWindow(limits.windowMs);
  const byAddress = new SlidingWindow(limits.windowMs);
  return {
    allowed(identifier: string, address: string, now = new Date()): boolean {
      const t = now.getTime();
      return byPair.count(pair(identifier, address), t) < limits.perIdentifier && byAddress.count(address, t) < limits.perAddress;
    },
    recordFailure(identifier: string, address: string, now = new Date()): void {
      byPair.add(pair(identifier, address), now.getTime());
      byAddress.add(address, now.getTime());
    },
    recordSuccess(identifier: string, address: string): void {
      byPair.clear(pair(identifier, address));
    },
    reset(): void {
      byPair.clearAll();
      byAddress.clearAll();
    },
  };
}

// Recovery and invitation-code requests: every request counts, 10 per identifier (from any address), 50 per address.
export function createRequestThrottle(limits: Limits = THROTTLE_LIMITS) {
  const byIdentifier = new SlidingWindow(limits.windowMs);
  const byAddress = new SlidingWindow(limits.windowMs);
  return {
    allowed(identifier: string, address: string, now = new Date()): boolean {
      const t = now.getTime();
      return byIdentifier.count(identity(identifier), t) < limits.perIdentifier && byAddress.count(address, t) < limits.perAddress;
    },
    record(identifier: string, address: string, now = new Date()): void {
      byIdentifier.add(identity(identifier), now.getTime());
      byAddress.add(address, now.getTime());
    },
    reset(): void {
      byIdentifier.clearAll();
      byAddress.clearAll();
    },
  };
}

// Code verification and resend: 50 per address; the per-code limits live in otp.ts.
export function createAddressThrottle(limits: Limits = THROTTLE_LIMITS) {
  const byAddress = new SlidingWindow(limits.windowMs);
  return {
    allowed(address: string, now = new Date()): boolean {
      return byAddress.count(address, now.getTime()) < limits.perAddress;
    },
    record(address: string, now = new Date()): void {
      byAddress.add(address, now.getTime());
    },
    reset(): void {
      byAddress.clearAll();
    },
  };
}

export const throttles = {
  signIn: createSignInThrottle(),
  recovery: createRequestThrottle(),
  invitationCode: createRequestThrottle(),
  // Signed-in requests for a contact-verification code, counted per account and address (FR-070).
  contactCode: createRequestThrottle(),
  codeAttempts: createAddressThrottle(),
};

export function resetThrottlesForTests(): void {
  for (const throttle of Object.values(throttles)) throttle.reset();
}
