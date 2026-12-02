import fs from 'node:fs';
import path from 'node:path';
import { describe, expect, it } from 'vitest';

const sourceRoot = path.join(__dirname, '..', '..', 'src');
const appendOnlyModels = [
  'timelineProgressUpdate',
  'timelineDateChange',
  'timelineResponsibleChange',
  'delay',
  'coordinationIssue',
  'coordinationIssueVendor',
  'historyEntry',
  'clientAdvance',
  'clientAdvanceReversal',
  'vendorImportRun',
  'vendorImportRow',
  // Feature 006 client finance (Constitution III, SC-008).
  'clientQuotation',
  'quotationRevision',
  'quotationStatusChange',
  'clientApproval',
  'clientPurchaseOrder',
  'purchaseOrderDecision',
  'purchaseOrderCancellation',
  'clientReceiptDecision',
  'financialAttachment',
  'financialAttachmentRemoval',
  // VM-002: permanent task status history, automatic milestone status history and migration flags (FR-016, FR-017, FR-028).
  'taskStatusChange',
  'milestoneStatusChange',
  'legacyReconciliationFlag',
];
const writeMethods = ['update', 'updateMany', 'upsert', 'delete', 'deleteMany'];
// Documents may be archived and restored (an update), but never deleted (FR-015, FR-016). A removed vendor-project
// assignment is kept as a past assignment (Feature 004 FR-013), so links are never deleted either. Project sections and
// section assignments are removed by flag and kept (Feature 005 FR-010, FR-017).
// VM-002: milestones and tasks are archived, and a vendor's milestone responsibility is ended, never deleted (spec 9.9).
const neverDeletedModels = ['document', 'vendorProjectLink', 'projectSection', 'sectionAssignment', 'milestone', 'task', 'milestoneVendor'];
const deleteMethods = ['delete', 'deleteMany'];

const appendOnlyPattern = new RegExp(`\\.(${appendOnlyModels.join('|')})\\s*\\.\\s*(${writeMethods.join('|')})\\s*\\(`);
const neverDeletedPattern = new RegExp(`\\.(${neverDeletedModels.join('|')})\\s*\\.\\s*(${deleteMethods.join('|')})\\s*\\(`);

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) return sourceFiles(full);
    return entry.name.endsWith('.ts') ? [full] : [];
  });
}

function offenders(pattern: RegExp): string[] {
  return sourceFiles(sourceRoot).flatMap((file) =>
    fs
      .readFileSync(file, 'utf8')
      .split('\n')
      .map((line, index) => ({ line, at: `${path.relative(sourceRoot, file)}:${index + 1}` }))
      .filter(({ line }) => pattern.test(line))
      .map(({ at, line }) => `${at} ${line.trim()}`),
  );
}

describe('append-only history and financial records', () => {
  it('never updates or deletes timeline history, history entries, client advances, reversals, or import runs and rows', () => {
    expect(offenders(appendOnlyPattern)).toEqual([]);
  });

  it('never deletes a document, a vendor-project assignment, a project section or a section assignment', () => {
    expect(offenders(neverDeletedPattern)).toEqual([]);
  });

  it('finds a write when one is present, so the checks above can fail', () => {
    expect(appendOnlyPattern.test('await tx.delay.deleteMany({})')).toBe(true);
    expect(appendOnlyPattern.test('await tx.clientAdvance.update({})')).toBe(true);
    expect(appendOnlyPattern.test('await prisma.historyEntry.delete({})')).toBe(true);
    expect(appendOnlyPattern.test('await tx.delay.create({})')).toBe(false);
    expect(appendOnlyPattern.test('await tx.clientAdvance.create({})')).toBe(false);
    expect(neverDeletedPattern.test('await tx.vendorProjectLink.delete({})')).toBe(true);
    expect(neverDeletedPattern.test('await tx.vendorProjectLink.update({})')).toBe(false);
    expect(neverDeletedPattern.test('await prisma.document.delete({ where })')).toBe(true);
    expect(neverDeletedPattern.test('await tx.document.deleteMany({})')).toBe(true);
    expect(neverDeletedPattern.test('await tx.document.update({ data: { archived: true } })')).toBe(false);
    expect(neverDeletedPattern.test('await tx.projectSection.delete({ where })')).toBe(true);
    expect(neverDeletedPattern.test('await tx.sectionAssignment.deleteMany({})')).toBe(true);
    expect(neverDeletedPattern.test('await tx.projectSection.update({ data: { removedAt } })')).toBe(false);
  });

  it('catches a write to VM-002 status history and a deletion of a milestone, task or responsibility', () => {
    expect(appendOnlyPattern.test('await tx.taskStatusChange.update({})')).toBe(true);
    expect(appendOnlyPattern.test('await tx.milestoneStatusChange.deleteMany({})')).toBe(true);
    expect(appendOnlyPattern.test('await tx.taskStatusChange.create({})')).toBe(false);
    expect(neverDeletedPattern.test('await tx.milestone.delete({ where })')).toBe(true);
    expect(neverDeletedPattern.test('await tx.task.deleteMany({})')).toBe(true);
    expect(neverDeletedPattern.test('await tx.milestoneVendor.deleteMany({})')).toBe(true);
    expect(neverDeletedPattern.test('await tx.milestoneVendor.updateMany({ data: { removedAt } })')).toBe(false);
  });

  it('catches a write to a Feature 006 financial record', () => {
    expect(appendOnlyPattern.test('await tx.clientApproval.update({})')).toBe(true);
    expect(appendOnlyPattern.test('await tx.financialAttachment.delete({})')).toBe(true);
    expect(appendOnlyPattern.test('await tx.quotationRevision.upsert({})')).toBe(true);
    expect(appendOnlyPattern.test('await tx.clientPurchaseOrder.create({})')).toBe(false);
  });
});
