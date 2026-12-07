import { StatusPill } from '../badges';
import { formatDate } from '../time';

// VM-004-FR-006, FR-007: the milestones a vendor is responsible for on one project, with VM-002 status, the separate
// Overdue flag, target date and "N of M tasks done", each opening the board at that milestone.

export interface ResponsibleMilestone {
  id: string;
  name: string;
  target_date: string | null;
  status: string;
  progress: { done: number; total: number; percent: number };
  overdue_days: number | null;
}

const STATUS: Record<string, string> = { NOT_STARTED: 'Not Started', IN_PROGRESS: 'In Progress', COMPLETED: 'Completed' };

export function ResponsibleMilestones({ projectId, milestones }: { projectId: string; milestones?: ResponsibleMilestone[] }) {
  if (!milestones) return null;
  if (milestones.length === 0) return <p className="meta">Not responsible for any milestone on this project.</p>;
  return (
    <div className="responsible-block">
      <p className="eyebrow">Responsible for</p>
      <ul className="responsible-list" aria-label="Responsible milestones">
        {milestones.map((milestone) => (
          <li key={milestone.id}>
            <span className="responsible-head">
              <a href={`#/projects/${projectId}?tab=board&milestone=${milestone.id}`}>{milestone.name}</a>
              <span className="record-row-pills">
                <StatusPill status={milestone.status} label={STATUS[milestone.status] ?? milestone.status} context="Milestone status" />
                {milestone.overdue_days !== null ? <StatusPill status="OVERDUE" label={`Overdue ${milestone.overdue_days} ${milestone.overdue_days === 1 ? 'day' : 'days'}`} /> : null}
              </span>
            </span>
            <span className="responsible-meta">
              <span className="muted">{milestone.target_date ? `Target date ${formatDate(milestone.target_date)}` : 'No target date'}</span>
              <span className="progress-bar" aria-hidden="true"><span style={{ width: `${milestone.progress.percent}%` }} /></span>
              <span className="muted">{milestone.progress.done} of {milestone.progress.total} tasks done</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
