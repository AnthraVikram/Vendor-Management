import { describe, expect, it } from 'vitest';
import { overdueOn } from '../../src/lib/milestone-status';

// VM-002 T004: "today" is the India Standard Time date, so the overdue flag turns at IST midnight, not UTC (FR-033, FR-038).
describe('milestone overdue at the India Standard Time day boundary', () => {
  it('turns overdue at 00:00 IST on the day after the target date', () => {
    // 2026-12-01 18:29:59Z is 23:59:59 IST on 1 December; 18:30:00Z is 00:00 IST on 2 December.
    expect(overdueOn('2026-12-01', 'IN_PROGRESS', new Date('2026-12-01T18:29:59Z'))).toBeNull();
    expect(overdueOn('2026-12-01', 'IN_PROGRESS', new Date('2026-12-01T18:30:00Z'))).toBe(1);
  });

  it('a reopened milestone becomes overdue again when its target date has passed', () => {
    const now = new Date('2026-12-02T06:00:00Z');
    expect(overdueOn('2026-11-30', 'COMPLETED', now)).toBeNull();
    expect(overdueOn('2026-11-30', 'IN_PROGRESS', now)).toBe(2);
  });
});
