import { describe, expect, it } from 'vitest';
import { phoneKey, phoneMatches, staffPhoneKey } from '../../src/lib/phone';

const vendor = (id: string, phone: string, alternatePhone: string | null = null) => ({ id, name: `Vendor ${id}`, phone, alternatePhone });

describe('phone matching (FR-030)', () => {
  it('ignores spaces, tabs, and dashes', () => {
    expect(phoneKey('98765 43210')).toBe(phoneKey('98765-43210'));
    expect(phoneKey(' 98765\t43210 ')).toBe(phoneKey('9876543210'));
    expect(phoneMatches({ phone: '98765 43210' }, [vendor('a', '98765-43210')])).toEqual([{ id: 'a', name: 'Vendor a' }]);
    expect(phoneMatches({ phone: ' 98765\t43210 ' }, [vendor('a', '9876543210')])).toEqual([{ id: 'a', name: 'Vendor a' }]);
  });

  it('compares phone and alternate phone in both directions', () => {
    expect(phoneMatches({ phone: '91111 22222' }, [vendor('a', '90000 00000', '91111-22222')])).toEqual([{ id: 'a', name: 'Vendor a' }]);
    expect(phoneMatches({ phone: '90000 99999', alternatePhone: '91111 22222' }, [vendor('a', '91111-22222')])).toEqual([
      { id: 'a', name: 'Vendor a' },
    ]);
  });

  it('never matches an empty or dash-only number', () => {
    expect(phoneMatches({ phone: '--' }, [vendor('a', '--'), vendor('b', '')])).toEqual([]);
    expect(phoneMatches({ phone: '' }, [vendor('a', ''), vendor('b', '--')])).toEqual([]);
    expect(phoneMatches({ phone: '98765 43210', alternatePhone: '' }, [vendor('a', '90000 00000', '')])).toEqual([]);
  });

  it('does not match different digits', () => {
    expect(phoneMatches({ phone: '98765 43211' }, [vendor('a', '98765 43210')])).toEqual([]);
  });

  it('returns every matching vendor once', () => {
    const others = [vendor('a', '98765 43210', '91111 22222'), vendor('b', '93333 44444'), vendor('c', '0', '98765-43210')];
    expect(phoneMatches({ phone: '98765-43210', alternatePhone: '91111-22222' }, others)).toEqual([
      { id: 'a', name: 'Vendor a' },
      { id: 'c', name: 'Vendor c' },
    ]);
  });
});

// VM-001 staff phone key (FR-031; T011; verification.md note U6). Separate from phoneKey, which vendors and imports use.
describe('staff phone key', () => {
  it('adds +91 to a 10-digit Indian number, ignoring spaces, dashes, dots and brackets', () => {
    for (const entered of ['9876543210', '98765 43210', '98765-43210', ' 98765.43210 ', '(98765) 43210']) {
      expect(staffPhoneKey(entered)).toBe('+919876543210');
    }
  });

  it('keeps a number entered with its country code', () => {
    expect(staffPhoneKey('+91 98765 43210')).toBe('+919876543210');
    expect(staffPhoneKey('+44 20 7946 0958')).toBe('+442079460958');
  });

  it('gives no key when the number cannot be normalised with certainty, so the caller flags it for review', () => {
    for (const entered of [
      '09876543210', // trunk prefix: not guessed
      '919876543210', // possibly with country code, but no +
      '+91 98765 4321', // +91 with 9 national digits
      '+91 98765 432100', // +91 with 11 national digits
      '987654321', // 9 digits
      '+1234567', // too short for any country
      '+1234567890123456', // longer than 15 digits
      '98765x43210',
      '++919876543210',
      '',
      '   ',
    ]) {
      expect(staffPhoneKey(entered)).toBeNull();
    }
    expect(staffPhoneKey(null)).toBeNull();
    expect(staffPhoneKey(undefined)).toBeNull();
  });

  it('leaves the vendor phone key unchanged', () => {
    expect(phoneKey('+91 98765-43210')).toBe('+919876543210');
    expect(phoneKey('98765 43210')).toBe('9876543210');
  });
});
