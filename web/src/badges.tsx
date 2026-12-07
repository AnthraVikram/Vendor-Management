// Display-only status pills. They show the same values the pages showed before, as readable words.

// VM-005-FR-003: one fixed map from status to treatment, covering the VM-001/002/004 table, the VM-001 account and
// invitation table and the VM-006 financial table. The owning module supplies the text; the pill adds no state.
export type Tone = 'neutral' | 'underway' | 'complete' | 'late' | 'refused';
const BY_TONE: Record<Tone, string[]> = {
  neutral: ['NOT_STARTED', 'PLANNED', 'ON_HOLD', 'NO_MILESTONES', 'NO_ACTIVITIES', 'ARCHIVED', 'PENDING', 'REPLACED', 'REVOKED', 'DRAFT', 'WITHDRAWN', 'CANCELLED', 'REVERSED', 'SUPERSEDED'],
  underway: ['IN_PROGRESS', 'ACTIVE', 'ONGOING', 'ACCEPTED', 'AWAITING_VERIFICATION', 'SUBMITTED', 'UNDER_REVIEW'],
  complete: ['DONE', 'COMPLETED', 'VERIFIED', 'APPROVED'],
  late: ['OVERDUE', 'DELAYED', 'EXPIRED', 'REQUIRES_CONTACT_CORRECTION', 'PASSWORD_CHANGE_REQUIRED'],
  refused: ['REJECTED', 'ERROR'],
};
export const STATUS_TONES: Record<string, Tone> = Object.fromEntries(
  (Object.entries(BY_TONE) as [Tone, string[]][]).flatMap(([tone, statuses]) => statuses.map((status) => [status, tone])),
);

export function toneOf(status: string): Tone {
  return STATUS_TONES[status] ?? 'neutral';
}

// `context` is read before the text by screen readers only, to tell kinds apart where two can read alike.
export function StatusPill({ status, label, context, className = '' }: { status: string; label: string; context?: string; className?: string }) {
  return (
    <span className={`status-badge tone-${toneOf(status)}${className ? ` ${className}` : ''}`}>
      {context ? <span className="visually-hidden">{context}: </span> : null}
      {label}
    </span>
  );
}

const PROJECT_STATUS: Record<string, string> = { PLANNED: 'Planned', ACTIVE: 'Active', ON_HOLD: 'On hold', COMPLETED: 'Completed' };
const AVAILABILITY: Record<string, string> = { AVAILABLE: 'Available', LIMITED: 'Limited', UNAVAILABLE: 'Unavailable' };

function tone(value: string): string {
  return value.toLowerCase().replace(/_/g, '-');
}

export function projectStatusName(status: string): string {
  return PROJECT_STATUS[status] ?? status;
}

export function ProjectStatusBadge({ status }: { status: string }) {
  return <StatusPill status={status} label={projectStatusName(status)} />;
}

export function AvailabilityBadge({ availability }: { availability: string | null }) {
  if (!availability) return <span className="status-badge status-muted">Not set</span>;
  return <span className={`status-badge availability-${tone(availability)}`}>{AVAILABILITY[availability] ?? availability}</span>;
}

// Import run counts. Each reads "Imported 2" in the text; CSS shows the number above its word.
export function ImportCounts({ imported, skipped, rejected, compact = false }: { imported: number; skipped: number; rejected: number; compact?: boolean }) {
  return (
    <ul className={`import-counts${compact ? ' compact' : ''}`}>
      <li className="count-imported"><span>Imported</span> <strong>{imported}</strong></li>
      <li className="count-skipped"><span>Skipped</span> <strong>{skipped}</strong></li>
      <li className="count-rejected"><span>Rejected</span> <strong>{rejected}</strong></li>
    </ul>
  );
}

const ASSIGNMENT_STATUS: Record<string, string> = {
  NO_MILESTONES: 'No milestones',
  NOT_STARTED: 'Not started',
  IN_PROGRESS: 'In progress',
  DELAYED: 'Delayed',
  COMPLETED: 'Completed',
};

// Worked out from the vendor's milestones on the project (VM-004-FR-011). The hidden prefix tells it apart from the
// project's own status badge for screen readers, since both can read "Completed".
export function AssignmentStatusBadge({ status }: { status: string }) {
  return <StatusPill status={status} label={ASSIGNMENT_STATUS[status] ?? status} context="Assignment status" className={`assignment-${tone(status)}`} />;
}

const HEALTH: Record<string, string> = { COMPLETED: 'Completed', DELAYED: 'Delayed', ONGOING: 'Ongoing' };

// Project health (Feature 004 FR-017): about the project as a whole, separate from the status staff choose.
export function HealthBadge({ health }: { health: string }) {
  return <StatusPill status={health} label={HEALTH[health] ?? health} context="Health" />;
}

// VM-002 progress, "N of M tasks done" (VM-004-FR-016). The text carries the meaning; the bar only repeats it.
export function ProgressMeter({ progress }: { progress: { done: number; total: number } }) {
  if (progress.total === 0) return <span className="muted">No tasks yet</span>;
  const percent = Math.round((progress.done / progress.total) * 100);
  return (
    <span className="progress-meter">
      <span>{progress.done} of {progress.total} tasks done</span>
      <span className="progress-bar" aria-hidden="true"><span style={{ width: `${percent}%` }} /></span>
    </span>
  );
}

export function ArchivedBadge() {
  return <StatusPill status="ARCHIVED" label="Archived" className="status-archived" />;
}
