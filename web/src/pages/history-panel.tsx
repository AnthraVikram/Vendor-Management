import { useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import { formatDate, formatDateTime } from '../time';
import { LoadFailure } from '../ui/load-failure';

// VM-001: id is null for the system actor ICON Emergency Recovery (DEC-27, SET-20).
interface Person {
  id: string | null;
  name: string;
}

interface Entry {
  id: string;
  action: string;
  changes: Record<string, { from: unknown; to: unknown }>;
  details: Record<string, unknown>;
  created_at: string;
  created_by: Person;
}

interface History {
  record: { created_at: string; created_by: Person; updated_at: string; updated_by: Person };
  entries: Entry[];
}

export type HistoryTarget =
  | 'vendor_id'
  | 'project_id'
  | 'document_id'
  | 'import_run_id'
  | 'client_advance_id'
  | 'client_quotation_id'
  | 'client_purchase_order_id'
  | 'staff_user_id'
  | 'staff_invitation_id';

// Shared with the dashboard's recent activity, so both use the same words (Feature 005 FR-023).
export const ACTIONS: Record<string, string> = {
  CREATED: 'Created',
  EDITED: 'Edited',
  ARCHIVED: 'Archived',
  RESTORED: 'Restored',
  REVERSED: 'Reversed',
  ASSIGNED: 'Assigned to project',
  ASSIGNMENT_EDITED: 'Assignment changed',
  UNASSIGNED: 'Removed from project',
  // Feature 005 sections (FR-019).
  SECTION_ADDED: 'Section added',
  SECTION_RENAMED: 'Section renamed',
  SECTION_EDITED: 'Section text changed',
  SECTIONS_REORDERED: 'Sections reordered',
  SECTION_REMOVED: 'Section removed',
  SECTION_RESTORED: 'Section restored',
  BLUEPRINT_APPLIED: 'Standard blueprint added',
  SECTION_ASSIGNED: 'Assigned to section',
  SECTION_ASSIGNMENT_EDITED: 'Section role changed',
  SECTION_UNASSIGNED: 'Removed from section',
  // Feature 006 client finance.
  REVISION_ADDED: 'Revision added',
  STATUS_CHANGED: 'Status changed',
  APPROVED: 'Approved',
  VERIFIED: 'Verified',
  REJECTED: 'Rejected',
  WITHDRAWN: 'Withdrawn',
  CANCELLED: 'Cancelled',
  ATTACHED: 'Document attached',
  ATTACHMENT_REMOVED: 'Attachment removed',
  SUPERSEDED: 'Attachment superseded',
  WARNING_CONFIRMED: 'Warning confirmed',
  // VM-001 staff and invitation events (FR-041).
  INVITED: 'Invited',
  INVITATION_REPLACED: 'Invitation replaced',
  INVITATION_REVOKED: 'Invitation revoked',
  ACTIVATED: 'Account activated',
  ROLE_CHANGED: 'Role changed',
  REVOKED: 'Account revoked',
  PASSWORD_RESET: 'Password reset',
  CONTACT_ADDED: 'Contact verification started',
  CONTACT_VERIFIED: 'Contact verified',
  CONTACT_CORRECTED: 'Contact corrected by an Administrator',
  PROFILE_EDITED: 'Profile edited',
  EMERGENCY_PASSWORD_RESET: 'Emergency password reset',
  EMERGENCY_CONTACT_CORRECTION: 'Emergency contact correction',
};

// Field and detail names that do not read well when simply un-snake-cased.
const NAMES: Record<string, string> = {
  gstin: 'GSTIN',
  gst_registered: 'GST registered',
  gst_legal_name: 'GST legal name',
  received_on: 'Date received',
  original_filename: 'File',
  imported_count: 'Imported',
  skipped_count: 'Skipped',
  rejected_count: 'Rejected',
  blueprint_applied: 'Standard sections',
  ended_assignments: 'Vendors taken off the section',
  // Feature 006 client finance.
  record_status: 'Status',
  revision_number: 'Revision',
  document_title: 'Document',
  po_number: 'PO number',
};

// Record states in client-finance details read as words (Feature 006).
const STATES: Record<string, string> = {
  DRAFT: 'Draft', SUBMITTED: 'Submitted', UNDER_REVIEW: 'Under review', APPROVED: 'Approved', REJECTED: 'Rejected',
  WITHDRAWN: 'Withdrawn', VERIFIED: 'Verified', REVERSED: 'Reversed', CANCELLED: 'Cancelled',
};
const STATE_KEYS = ['record_status', 'from', 'to'];

function fieldName(key: string): string {
  if (NAMES[key]) return NAMES[key];
  const words = key.replace(/_/g, ' ');
  return words.charAt(0).toUpperCase() + words.slice(1);
}

function value(raw: unknown): string {
  if (raw === null || raw === undefined || raw === '') return '(blank)';
  if (typeof raw === 'boolean') return raw ? 'Yes' : 'No';
  if (Array.isArray(raw)) return raw.length > 0 ? raw.join(', ') : '(none)';
  // Assignment entries name the vendor and the project as { id, name } (Feature 004).
  if (typeof raw === 'object' && 'name' in raw) return String((raw as { name: unknown }).name);
  // Stored calendar dates (for example a date received) read like every other date (Feature 005 FR-042).
  if (typeof raw === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(raw)) return formatDate(raw);
  return String(raw);
}

const when = formatDateTime;

// Stored details come back in the database's key order; known ones are shown in a fixed, readable order.
const DETAIL_ORDER = [
  'imported_count', 'skipped_count', 'rejected_count', 'amount', 'received_on', 'reason', 'title', 'original_filename', 'import_run_id',
  'vendor', 'project', 'section', 'role_on_project', 'scope_of_work', 'note', 'role_in_section',
];
const detailRank = (key: string) => (DETAIL_ORDER.includes(key) ? DETAIL_ORDER.indexOf(key) : DETAIL_ORDER.length);
// Internal ids that mean nothing to staff.
const HIDDEN_DETAILS = [
  'assignment_id',
  // Feature 006 internal ids.
  'revision_id', 'approval_id', 'receipt_id', 'purchase_order_id', 'attachment_id', 'document_id', 'supersedes_attachment_id', 'superseded_document_id',
];

function Details({ details }: { details: Record<string, unknown> }) {
  return (
    <>
      {Object.entries(details).filter(([key]) => !HIDDEN_DETAILS.includes(key)).sort(([a], [b]) => detailRank(a) - detailRank(b)).map(([key, raw]) =>
        key === 'import_run_id' ? (
          <p key={key} className="history-detail"><a href={`#/vendor-imports?run=${String(raw)}`}>From an import</a></p>
        ) : (
          <p key={key} className="history-detail">
            <span className="history-field">{fieldName(key)}</span>: <span className="history-value">{key === 'amount' ? `₹${String(raw)}` : STATE_KEYS.includes(key) && typeof raw === 'string' ? (STATES[raw] ?? raw) : value(raw)}</span>
          </p>
        ),
      )}
    </>
  );
}

// A collapsible, read-only history (FR-027, FR-028). It loads only when opened. Nothing here edits or removes an entry.
export function HistoryPanel({ target, id, label = 'History' }: { target: HistoryTarget; id: string; label?: string }) {
  const [open, setOpen] = useState(false);
  const [history, setHistory] = useState<History | null>(null);
  const [error, setError] = useState('');
  // The record this panel currently belongs to. A page can reuse the panel for another record (for example,
  // moving from one vendor to the next), so it closes, forgets what it loaded, and ignores late replies.
  const current = useRef(`${target}:${id}`);

  useEffect(() => {
    current.current = `${target}:${id}`;
    setOpen(false);
    setHistory(null);
    setError('');
  }, [target, id]);

  function fetchHistory() {
    const requestedFor = `${target}:${id}`;
    setError('');
    api<History>(`/api/history?${target}=${encodeURIComponent(id)}`)
      .then((loaded) => {
        if (current.current === requestedFor) setHistory(loaded);
      })
      .catch((caught: Error) => {
        if (current.current === requestedFor) setError(caught.message);
      });
  }

  function toggle() {
    if (!open) fetchHistory();
    setOpen(!open);
  }

  return (
    <section className={`history-panel${open ? ' is-open' : ''}`} aria-label={label}>
      <button type="button" className="secondary small history-toggle" aria-expanded={open} onClick={toggle}>
        <span className="chevron" aria-hidden="true" />
        {open ? 'Hide history' : 'Show history'}
      </button>
      {open && error ? <LoadFailure message={error} onRetry={fetchHistory} /> : null}
      {open && history ? (
        <div className="grid history">
          <div className="history-record">
            <p>Created by {history.record.created_by.name} on {when(history.record.created_at)}</p>
            <p>Last updated by {history.record.updated_by.name} on {when(history.record.updated_at)}</p>
          </div>
          {history.entries.length === 0 ? (
            <p className="empty">No changes recorded since history began.</p>
          ) : (
            <ul className="history-timeline" aria-label="History entries">
              {history.entries.map((entry) => (
                <li key={entry.id} className={`history-entry action-${entry.action.toLowerCase()}`}>
                  <p className="history-head">
                    <strong className="history-action">{ACTIONS[entry.action] ?? entry.action}</strong> · {entry.created_by.name} · <span className="history-when">{when(entry.created_at)}</span>
                  </p>
                  {Object.entries(entry.changes).map(([field, change]) => (
                    <p key={field} className="history-change">
                      <span className="history-field">{fieldName(field)}</span>: <span className="history-from">{value(change.from)}</span> → <span className="history-to">{value(change.to)}</span>
                    </p>
                  ))}
                  <Details details={entry.details} />
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : null}
    </section>
  );
}
