// VM-003 retention rules (FR-021 to FR-027, research R-01). Pure: it takes the completion date VM-001 already derived
// (VM-001-FR-055, the project read's `completed_on`) and never works it out itself. It names the rule that applies and
// gives no end date and no permission to delete: nothing in the system deletes documents (FR-023, FR-024, FR-027).
// Who classifies a document is still open (DEC-03); the classification is an input only and is stored nowhere.

export type DocumentClassification = 'FINANCIAL' | 'LEGAL';

export type DocumentRetention =
  // The longer period required by law, accounting policy, contract or a dispute (FR-022); not a fixed number here.
  | { rule: 'LONGER_REQUIRED_PERIOD'; classification: DocumentClassification }
  // Kept for as long as the vendor record exists (FR-026).
  | { rule: 'WHILE_VENDOR_RECORD_EXISTS' }
  // At least 3 years from formal completion; start null means the period has not started (FR-021, FR-025).
  | { rule: 'ORDINARY_PROJECT'; start: string | null; minimumYears: 3 };

export type RetentionInput =
  | { parent: 'PROJECT'; completedOn: string | null; classification?: DocumentClassification }
  | { parent: 'VENDOR'; classification?: DocumentClassification };

export function documentRetention(input: RetentionInput): DocumentRetention {
  if (input.classification) return { rule: 'LONGER_REQUIRED_PERIOD', classification: input.classification };
  if (input.parent === 'VENDOR') return { rule: 'WHILE_VENDOR_RECORD_EXISTS' };
  return { rule: 'ORDINARY_PROJECT', start: input.completedOn, minimumYears: 3 };
}
