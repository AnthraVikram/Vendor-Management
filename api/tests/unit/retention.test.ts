import { describe, expect, it } from 'vitest';
import { documentRetention } from '../../src/lib/retention';

// VM-003 T007 (FR-021 to FR-027, research R-01). The function takes the completion date VM-001 already derived
// (VM-001-FR-055) and never works it out itself. It says which retention rule applies; it never says a document may go.
describe('document retention (VM-003 US4)', () => {
  it('starts the ordinary 3-year period on the completion date of a Completed project (FR-021, FR-025)', () => {
    expect(documentRetention({ parent: 'PROJECT', completedOn: '2026-11-30' })).toEqual({ rule: 'ORDINARY_PROJECT', start: '2026-11-30', minimumYears: 3 });
  });

  it('has not started for a project with no current completion date: open, reopened or unknown (FR-025)', () => {
    expect(documentRetention({ parent: 'PROJECT', completedOn: null })).toEqual({ rule: 'ORDINARY_PROJECT', start: null, minimumYears: 3 });
  });

  it('keeps a vendor-only document for as long as the vendor record exists, with no start date (FR-026)', () => {
    expect(documentRetention({ parent: 'VENDOR' })).toEqual({ rule: 'WHILE_VENDOR_RECORD_EXISTS' });
  });

  it('lets a financial or legal classification take precedence over the ordinary and vendor rules (FR-022, FR-026)', () => {
    for (const classification of ['FINANCIAL', 'LEGAL'] as const) {
      const longer = { rule: 'LONGER_REQUIRED_PERIOD', classification };
      expect(documentRetention({ parent: 'PROJECT', completedOn: '2026-11-30', classification })).toEqual(longer);
      expect(documentRetention({ parent: 'PROJECT', completedOn: null, classification })).toEqual(longer);
      expect(documentRetention({ parent: 'VENDOR', classification })).toEqual(longer);
    }
  });

  it('never gives an end date or permission to delete (FR-023, FR-024, FR-027)', () => {
    const answers = [
      documentRetention({ parent: 'PROJECT', completedOn: '2020-01-01' }),
      documentRetention({ parent: 'PROJECT', completedOn: null }),
      documentRetention({ parent: 'VENDOR' }),
      documentRetention({ parent: 'VENDOR', classification: 'LEGAL' }),
    ];
    for (const answer of answers) {
      expect(Object.keys(answer).filter((key) => /end|delet|remov|purge|expire/i.test(key))).toEqual([]);
    }
  });
});
