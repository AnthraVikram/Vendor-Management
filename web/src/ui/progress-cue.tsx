// VM-005 T021 (FR-028, FR-030): worked out from the progress VM-002 supplies. Stores nothing, compares no people, and
// has no points, streaks, badges or leaderboards. No cue when there are no tasks.
export function ProgressCue({ done, total }: { done: number; total: number }) {
  if (total === 0) return null;
  const complete = done === total;
  return (
    <span className={`progress-meter${complete ? ' is-complete' : ''}`}>
      <span>{done} of {total} tasks done</span>
      <span className="progress-bar" aria-hidden="true"><span style={{ width: `${Math.round((done / total) * 100)}%` }} /></span>
      {complete ? <span className="all-done"><span aria-hidden="true">✓ </span>All tasks done</span> : null}
    </span>
  );
}

// The message after a task moves to Done (FR-028). It changes no status.
export function taskDoneMessage(task: string, progress: { done: number; total: number }): string {
  const done = progress.total > 0 && progress.done === progress.total ? 'All tasks done.' : `${progress.done} of ${progress.total} tasks done.`;
  return `${task} moved to Done. ${done}`;
}
