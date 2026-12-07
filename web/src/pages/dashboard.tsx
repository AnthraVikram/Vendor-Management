import { useEffect, useState } from 'react';
import { api } from '../api/client';
import { ArchivedBadge, HealthBadge, StatusPill } from '../badges';
import { formatDate, formatDateTime } from '../time';
import { FeedPanel } from '../ui/feed-panel';
import { LoadFailure } from '../ui/load-failure';
import { SegmentBar } from '../ui/segment-bar';
import { Skeleton } from '../ui/skeleton';
import { STATE_LABELS } from './client-finance/money';
import { ACTIONS } from './history-panel';

// VM-004 dashboard (approved T024-A to T024-E, SET-32, SET-33): a metric strip, the Attention required workspace with
// the milestone groups, a Portfolio column of existing figures, and three equal panels that page on their own. Every
// figure comes from the server (VM-002 progress, status and overdue; VM-006 money); nothing is worked out here.

interface Ref { id: string; name: string }
type Group = 'OVERDUE' | 'DUE_TODAY' | 'COMING_SOON' | 'UPCOMING';
type Progress = { done: number; total: number; percent: number };

interface MilestoneRow {
  id: string;
  name: string;
  target_date: string | null;
  status: string;
  progress: Progress;
  overdue_days: number | null;
  group: Group | null;
  project: Ref;
  responsible: { kind: string; vendors: (Ref & { archived: boolean })[]; label: string };
  last_task_change_at: string | null;
}

interface AttentionProject {
  id: string;
  name: string;
  health: string;
  progress: Progress;
  overdue_count: number;
  reasons: ({ type: 'PAST_EXPECTED_COMPLETION' } | { type: 'OVERDUE_MILESTONES'; count: number })[];
}

interface DashboardData {
  today: string;
  milestones: MilestoneRow[];
  attention_projects: AttentionProject[];
}

interface Summary {
  vendors: { active: number };
  projects: Record<string, number>;
  projects_archived: number;
  client_advances?: { standing_total: string; received_this_month: string; month: string; labels: { standing_total: string; received_this_month: string } };
}

interface Overview {
  counts: { vendors_all: number; vendors_archived: number; projects_not_archived: number; projects_in_progress: number; projects_archived: number };
  health: Record<'ONGOING' | 'DELAYED' | 'COMPLETED', number>;
  progress: { id: string; name: string; status: string; health: string; done: number; total: number; percent: number }[];
}

const MILESTONE_STATUS: Record<string, string> = { NOT_STARTED: 'Not Started', IN_PROGRESS: 'In Progress', COMPLETED: 'Completed' };

function boardLink(projectId: string, milestoneId: string): string {
  return `#/projects/${projectId}?tab=board&milestone=${milestoneId}`;
}

function days(count: number): string {
  return `${count} ${count === 1 ? 'day' : 'days'}`;
}

function TasksDone({ progress }: { progress: Progress }) {
  return (
    <span className="tasks-done">
      <span>{progress.done} of {progress.total} tasks done</span>
      <span className="progress-bar" aria-hidden="true"><span style={{ width: `${progress.percent}%` }} /></span>
    </span>
  );
}

// ---------------------------------------------------------------- metric strip (FR-023, FR-024, FR-025)

function Metric({ href, value, label }: { href: string; value: string; label: string }) {
  return (
    <a className="metric" href={href}>
      <strong>{value}</strong>
      <span>{label}</span>
    </a>
  );
}

function MetricStrip({ summary, overview }: { summary: Summary | null; overview: Overview | null }) {
  if (!summary && !overview) return <Skeleton label="Loading figures" rows={1} />;
  return (
    <section className="metric-strip" aria-label="At a glance">
      {summary?.client_advances ? (
        <div className="metric-group">
          <h2 className="eyebrow">Client advances</h2>
          <div className="metrics">
            <Metric href="#/client-advances?scope=all" value={`₹${summary.client_advances.standing_total}`} label={summary.client_advances.labels.standing_total} />
            <Metric href="#/client-advances?scope=month" value={`₹${summary.client_advances.received_this_month}`} label={summary.client_advances.labels.received_this_month} />
          </div>
        </div>
      ) : null}
      {overview ? (
        <div className="metric-group">
          <h2 className="eyebrow">Projects</h2>
          <div className="metrics">
            <Metric href="#/projects?view=active" value={String(overview.counts.projects_not_archived)} label="Projects, not archived" />
            <Metric href="#/projects?view=active&progress=in_progress" value={String(overview.counts.projects_in_progress)} label="Projects in progress" />
          </div>
        </div>
      ) : null}
      <div className="metric-group">
        <h2 className="eyebrow">Vendors</h2>
        <div className="metrics">
          {summary ? <Metric href="#/vendors" value={String(summary.vendors.active)} label="Vendors" /> : null}
          {overview ? <Metric href="#/vendors?view=active" value={String(overview.counts.vendors_all)} label="Vendors, all" /> : null}
          {overview ? <Metric href="#/vendors?view=archived" value={String(overview.counts.vendors_archived)} label="Vendors, archived" /> : null}
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- attention required (FR-019, FR-020, FR-022, FR-029)

const GROUPS: { key: Group | 'ALL'; label: string; empty: string }[] = [
  { key: 'OVERDUE', label: 'Overdue', empty: 'No overdue milestones' },
  { key: 'DUE_TODAY', label: 'Due today', empty: 'No milestones due today' },
  { key: 'COMING_SOON', label: 'Coming soon', empty: 'No milestones due in the next 7 days' },
  { key: 'UPCOMING', label: 'Upcoming', empty: 'No upcoming milestones' },
  { key: 'ALL', label: 'All', empty: 'No open milestones' },
];
type Sort = 'TARGET' | 'PROJECT' | 'CHANGE';

function byTarget(a: MilestoneRow, b: MilestoneRow): number {
  if (a.overdue_days !== null && b.overdue_days !== null && a.overdue_days !== b.overdue_days) return b.overdue_days - a.overdue_days;
  return (a.target_date ?? '9999-12-31').localeCompare(b.target_date ?? '9999-12-31') || a.project.name.localeCompare(b.project.name) || a.name.localeCompare(b.name);
}

// FR-020: target date by default (Overdue most days first), project name, or newest task status change with none last.
function sortRows(rows: MilestoneRow[], sort: Sort): MilestoneRow[] {
  return [...rows].sort((a, b) => {
    if (sort === 'PROJECT') return a.project.name.localeCompare(b.project.name) || byTarget(a, b);
    if (sort === 'CHANGE' && a.last_task_change_at !== b.last_task_change_at) {
      if (a.last_task_change_at === null) return 1;
      if (b.last_task_change_at === null) return -1;
      return b.last_task_change_at.localeCompare(a.last_task_change_at);
    }
    return byTarget(a, b);
  });
}

// A milestone matches a vendor filter when that vendor is one of its responsible vendors (FR-020).
function matchesResponsible(row: MilestoneRow, filter: string): boolean {
  if (!filter) return true;
  if (filter === 'FIRM_TEAM' || filter === 'NONE') return row.responsible.kind === filter || (filter === 'NONE' && row.responsible.kind === 'VENDORS' && row.responsible.vendors.length === 0);
  return row.responsible.vendors.some((vendor) => vendor.id === filter);
}

function uniqueById<T extends Ref>(rows: T[]): T[] {
  return [...new Map(rows.map((row) => [row.id, row])).values()].sort((a, b) => a.name.localeCompare(b.name));
}

function Responsible({ row }: { row: MilestoneRow }) {
  if (row.responsible.kind === 'VENDORS' && row.responsible.vendors.length > 0) {
    return (
      <>
        {row.responsible.vendors.map((vendor, index) => (
          // Spec edge case: an archived responsible vendor is still shown, marked archived.
          <span key={vendor.id}>{index > 0 ? ', ' : ''}<a href={`#/vendors/${vendor.id}`}>{vendor.name}</a>{vendor.archived ? <> <ArchivedBadge /></> : null}</span>
        ))}
      </>
    );
  }
  return <>{row.responsible.label}</>;
}

function AttentionRows({ projects }: { projects: AttentionProject[] }) {
  if (projects.length === 0) return <p className="empty">No projects need attention</p>;
  return (
    <ul className="attention-rows" aria-label="Projects needing attention">
      {projects.map((project) => (
        <li key={project.id} className={`attention-row ${project.health === 'DELAYED' ? 'is-delayed' : 'is-overdue'}`}>
          <div className="attention-main">
            <a href={`#/projects/${project.id}`}>{project.name}</a>
            <span className="attention-reasons">
              {project.reasons.map((reason) => (
                <span key={reason.type} className={`reason ${reason.type === 'PAST_EXPECTED_COMPLETION' ? 'reason-past' : 'reason-overdue'}`}>
                  {reason.type === 'PAST_EXPECTED_COMPLETION' ? 'Past expected completion date' : `${reason.count} overdue ${reason.count === 1 ? 'milestone' : 'milestones'}`}
                </span>
              ))}
            </span>
          </div>
          <div className="attention-side">
            <HealthBadge health={project.health} />
            <span className="attention-progress">
              <span>{project.progress.done} of {project.progress.total} tasks done · {project.progress.percent}%</span>
              <span className="progress-bar" aria-hidden="true"><span style={{ width: `${project.progress.percent}%` }} /></span>
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}

// Choices live only in this component, so they reset on every visit (decision D4).
function MilestoneGroups({ milestones }: { milestones: MilestoneRow[] }) {
  const [group, setGroup] = useState<Group | 'ALL'>('OVERDUE');
  const [projectId, setProjectId] = useState('');
  const [responsible, setResponsible] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState<Sort>('TARGET');

  const filtered = milestones.filter((row) => (!projectId || row.project.id === projectId) && matchesResponsible(row, responsible) && (!status || row.status === status));
  const inGroup = (key: Group | 'ALL') => filtered.filter((row) => key === 'ALL' || row.group === key);
  const chosen = GROUPS.find((entry) => entry.key === group)!;
  const rows = sortRows(inGroup(group), sort);
  const groupHasRows = milestones.some((row) => group === 'ALL' || row.group === group);
  const projects = uniqueById(milestones.map((row) => row.project));
  const vendors = uniqueById(milestones.flatMap((row) => row.responsible.vendors));
  const largest = Math.max(1, ...GROUPS.filter((entry) => entry.key !== 'ALL').map((entry) => inGroup(entry.key).length));

  return (
    <section className="milestone-groups" aria-labelledby="dashboard-milestones">
      <div className="section-line">
        <h3 id="dashboard-milestones">Milestones by target date</h3>
        <span className="muted">Open milestones on active projects · today is the IST date</span>
      </div>
      {/* The group selector doubles as the chart of group counts (FR-019, FR-035). */}
      <div className="group-picker" role="radiogroup" aria-label="Milestone group">
        {GROUPS.map((entry) => {
          const count = inGroup(entry.key).length;
          return (
            <label key={entry.key} className={`group-tile${entry.key === group ? ' is-selected' : ''}${entry.key === 'OVERDUE' ? ' is-overdue' : ''}`}>
              <input type="radio" name="milestone-group" value={entry.key} checked={entry.key === group} onChange={() => setGroup(entry.key)} />
              <span className="group-label">{entry.label}</span>
              <strong className="group-count">{count}</strong>
              <span className="group-bar" aria-hidden="true"><span style={{ width: `${entry.key === 'ALL' ? 100 : Math.round((count / largest) * 100)}%` }} /></span>
            </label>
          );
        })}
      </div>
      <fieldset className="milestone-filters">
        <legend className="visually-hidden">Filter and sort</legend>
        <label>
          <span className="visually-hidden">Project</span>
          <select value={projectId} onChange={(event) => setProjectId(event.target.value)} aria-label="Project">
            <option value="">All projects</option>
            {projects.map((project) => <option key={project.id} value={project.id}>{project.name}</option>)}
          </select>
        </label>
        <label>
          <span className="visually-hidden">Responsible party</span>
          <select value={responsible} onChange={(event) => setResponsible(event.target.value)} aria-label="Responsible party">
            <option value="">Anyone responsible</option>
            <option value="FIRM_TEAM">Firm team</option>
            <option value="NONE">None</option>
            {vendors.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.name}</option>)}
          </select>
        </label>
        <label>
          <span className="visually-hidden">Status</span>
          <select value={status} onChange={(event) => setStatus(event.target.value)} aria-label="Status">
            <option value="">Any status</option>
            <option value="NOT_STARTED">Not Started</option>
            <option value="IN_PROGRESS">In Progress</option>
          </select>
        </label>
        <label className="sort-control">
          Sort
          <select value={sort} onChange={(event) => setSort(event.target.value as Sort)}>
            <option value="TARGET">Target date</option>
            <option value="PROJECT">Project name</option>
            <option value="CHANGE">Most recent task change</option>
          </select>
        </label>
      </fieldset>
      <div role="region" aria-label={chosen.label} aria-live="polite">
        {rows.length === 0 ? (
          groupHasRows ? (
            <p className="empty">No milestones match these filters</p>
          ) : group === 'OVERDUE' ? (
            <p className="positive-empty" role="status">
              <svg width="24" height="24" viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="9" fill="currentColor" /><path d="M5.5 10.2l3 3 6-6.4" stroke="#fff" strokeWidth="2" fill="none" strokeLinecap="round" strokeLinejoin="round" /></svg>
              {chosen.empty}
            </p>
          ) : (
            <p className="empty">{chosen.empty}</p>
          )
        ) : (
          <table className="milestone-table">
            <thead>
              <tr><th scope="col">Milestone</th><th scope="col">Responsible</th><th scope="col">Target date</th><th scope="col">Status</th>{group === 'OVERDUE' ? <th scope="col">Overdue</th> : null}<th scope="col">Tasks</th></tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  <td data-label="Milestone">
                    <a className="milestone-name" href={boardLink(row.project.id, row.id)}>{row.name}</a>
                    <a className="milestone-project" href={`#/projects/${row.project.id}`}>{row.project.name}</a>
                  </td>
                  <td data-label="Responsible"><Responsible row={row} /></td>
                  <td data-label="Target date" className="nowrap">{row.target_date ? formatDate(row.target_date) : 'No target date'}</td>
                  <td data-label="Status">
                    <StatusPill status={row.status} label={MILESTONE_STATUS[row.status] ?? row.status} context="Milestone status" />
                    {group !== 'OVERDUE' && row.overdue_days !== null ? <span className="overdue-days"> Overdue {days(row.overdue_days)}</span> : null}
                  </td>
                  {group === 'OVERDUE' ? <td data-label="Overdue" className="nowrap"><strong className="overdue-days">{days(row.overdue_days ?? 0)}</strong></td> : null}
                  <td data-label="Tasks"><TasksDone progress={row.progress} /></td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </section>
  );
}

function AttentionWorkspace({ data }: { data: DashboardData }) {
  return (
    <section className="attention-workspace surface" aria-labelledby="dashboard-attention">
      <div className="workspace-head">
        <div>
          <p className="eyebrow">What needs attention</p>
          <h2 id="dashboard-attention">Attention required</h2>
        </div>
        <span className="count-chip">{data.attention_projects.length} {data.attention_projects.length === 1 ? 'project' : 'projects'}</span>
      </div>
      <div className="workspace-body">
        <AttentionRows projects={data.attention_projects} />
        <MilestoneGroups milestones={data.milestones} />
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- portfolio (FR-017, FR-024, FR-026, FR-035)

function Portfolio({ summary, overview }: { summary: Summary | null; overview: Overview | null }) {
  return (
    <section className="portfolio surface" aria-label="Portfolio">
      {overview ? (
        <div className="portfolio-part">
          <SegmentBar
            title={`Project health · ${overview.counts.projects_not_archived} active projects`}
            segments={[
              { key: 'ONGOING', label: 'Ongoing', value: overview.health.ONGOING, href: '#/projects?view=active&health=ONGOING', tone: 'neutral' },
              { key: 'DELAYED', label: 'Delayed', value: overview.health.DELAYED, href: '#/projects?view=active&health=DELAYED', tone: 'late' },
              { key: 'COMPLETED', label: 'Completed', value: overview.health.COMPLETED, href: '#/projects?view=active&health=COMPLETED', tone: 'complete' },
            ]}
          />
        </div>
      ) : null}
      {summary ? (
        <div className="portfolio-part">
          <SegmentBar
            title="Projects by status · not archived"
            segments={[
              { key: 'PLANNED', label: 'Planned', value: summary.projects.PLANNED ?? 0, href: '#/projects?status=PLANNED', tone: 'planned' },
              { key: 'ACTIVE', label: 'Active', value: summary.projects.ACTIVE ?? 0, href: '#/projects?status=ACTIVE', tone: 'active' },
              { key: 'ON_HOLD', label: 'On hold', value: summary.projects.ON_HOLD ?? 0, href: '#/projects?status=ON_HOLD', tone: 'hold' },
              { key: 'COMPLETED', label: 'Completed', value: summary.projects.COMPLETED ?? 0, href: '#/projects?status=COMPLETED', tone: 'complete' },
            ]}
            footer={<a className="archived-count" href="#/projects?view=archived"><span>Archived projects</span><strong>{summary.projects_archived}</strong></a>}
          />
        </div>
      ) : null}
      {overview ? (
        <div className="portfolio-part portfolio-progress">
          <div className="section-line">
            <h3 className="eyebrow">Lowest progress · not Completed</h3>
            <a href="#/projects?sort=progress">All projects</a>
          </div>
          {overview.progress.length > 0 ? (
            <ul className="progress-list">
              {overview.progress.map((row) => (
                <li key={row.id}>
                  <a href={`#/projects/${row.id}`}>
                    <span className="progress-name">{row.name} <HealthBadge health={row.health} /></span>
                    <span className="progress-figure">{row.done} of {row.total} tasks done · <strong>{row.percent}%</strong></span>
                    <span className="progress-bar" aria-hidden="true"><span style={{ width: `${row.percent}%` }} /></span>
                  </a>
                </li>
              ))}
            </ul>
          ) : (
            <div className="empty-box">
              <p className="empty">No projects are in progress yet. A project shows here once it has tasks.</p>
              <a className="button secondary" href="#/projects?add=1">Add a project</a>
            </div>
          )}
        </div>
      ) : null}
    </section>
  );
}

// ---------------------------------------------------------------- the three bottom panels (FR-021, FR-026, FR-034)

interface DelayOrIssue {
  kind: 'DELAY' | 'COORDINATION_ISSUE';
  id: string;
  text: string;
  project: Ref;
  level: 'PROJECT' | 'MILESTONE' | 'TASK';
  milestone: Ref | null;
  task: Ref | null;
  vendors: Ref[];
  created_at: string;
  created_by: Ref;
}

interface Activity {
  id: string;
  action: string;
  target: { kind: string; id: string; name: string };
  status?: string | null;
  created_at: string;
  created_by: { id: string | null; name: string };
}

interface UpdatedProject { id: string; name: string; status: string; updated_at: string; progress: Progress; health: string }

const CLIENT_FINANCE_KINDS: Record<string, string> = {
  client_advance: 'Client advance',
  client_receipt: 'Client receipt',
  client_quotation: 'Client quotation',
  client_purchase_order: 'Client purchase order',
};
const PROJECT_STATUS: Record<string, string> = { PLANNED: 'Planned', ACTIVE: 'Active', ON_HOLD: 'On hold', COMPLETED: 'Completed' };

function recordLink(row: DelayOrIssue): string {
  if (row.milestone) return boardLink(row.project.id, row.milestone.id);
  return `#/projects/${row.project.id}?tab=board`;
}

function DelayRows(rows: DelayOrIssue[]) {
  return (
    <ul className="feed-list">
      {rows.map((row) => (
        <li key={`${row.kind}-${row.id}`} className="feed-row">
          <span className="feed-row-top">
            <span className={`kind ${row.kind === 'DELAY' ? 'kind-delay' : 'kind-issue'}`}>{row.kind === 'DELAY' ? 'Delay' : 'Coordination issue'}</span>
            <time className="muted" dateTime={row.created_at}>{formatDateTime(row.created_at)}</time>
          </span>
          <a className="feed-row-title" href={recordLink(row)}>{row.text}</a>
          <span className="muted">
            {row.project.name}
            {row.milestone ? ` › ${row.milestone.name}` : ''}
            {row.task ? ` › ${row.task.name} (task)` : ''}
            {row.vendors.length > 0 ? ` · ${row.vendors.map((vendor) => vendor.name).join(', ')}` : ''}
          </span>
          <span className="muted">Recorded by {row.created_by.name}</span>
        </li>
      ))}
    </ul>
  );
}

function activityTarget(target: Activity['target']) {
  if (target.kind === 'vendor') return <a href={`#/vendors/${target.id}`}>{target.name}</a>;
  const link = <a href={`#/projects/${target.id}`}>{target.name}</a>;
  // Feature 006: client-finance records are named by kind; a Feature 003 advance line is unchanged.
  const kind = CLIENT_FINANCE_KINDS[target.kind];
  return kind ? <>{kind} on {link}</> : link;
}

// A vertical timeline grouped by IST day (SET-32).
function ActivityRows(rows: Activity[]) {
  const days: [string, Activity[]][] = [];
  for (const row of rows) {
    const day = formatDate(row.created_at.slice(0, 10));
    const last = days[days.length - 1];
    if (last && last[0] === day) last[1].push(row);
    else days.push([day, [row]]);
  }
  return (
    <div className="timeline">
      {days.map(([day, entries]) => (
        <div key={day} className="timeline-day">
          <h3 className="timeline-date">{day}</h3>
          <ul>
            {entries.map((row) => (
              <li key={row.id} className={`timeline-event${CLIENT_FINANCE_KINDS[row.target.kind] ? ' is-finance' : ''}`}>
                <span>{ACTIONS[row.action] ?? row.action}: {activityTarget(row.target)}{row.status ? ` · ${STATE_LABELS[row.status] ?? row.status}` : null}</span>
                <span className="muted">{row.created_by.name} · <time dateTime={row.created_at}>{formatDateTime(row.created_at)}</time></span>
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}

function UpdatedRows(rows: UpdatedProject[]) {
  return (
    <ul className="feed-list">
      {rows.map((row) => (
        <li key={row.id} className="feed-row updated-row">
          <span className="feed-row-top">
            <a className="feed-row-title" href={`#/projects/${row.id}`}>{row.name}</a>
            <StatusPill status={row.status} label={PROJECT_STATUS[row.status] ?? row.status} context="Project status" />
            {row.health !== 'COMPLETED' ? <HealthBadge health={row.health} /> : null}
          </span>
          <span className="updated-progress">
            <span className="progress-bar" aria-hidden="true"><span style={{ width: `${row.progress.percent}%` }} /></span>
            <span className="muted">{row.progress.percent}% · {row.progress.done} of {row.progress.total} tasks done</span>
          </span>
          <span className="muted">Updated <time dateTime={row.updated_at}>{formatDateTime(row.updated_at)}</time></span>
        </li>
      ))}
    </ul>
  );
}

function BottomPanels() {
  return (
    <div className="feed-panels">
      <FeedPanel<DelayOrIssue>
        id="feed-delays"
        title="Recent delays and coordination issues"
        url="/api/dashboard/feeds/delays-issues"
        empty={<p className="empty">No delays or coordination issues yet</p>}
        rowKey={(row) => `${row.kind}-${row.id}`}
        renderRows={DelayRows}
      />
      <FeedPanel<Activity>
        id="feed-activity"
        title="Recent activity"
        url="/api/dashboard/feeds/activity"
        empty={<p className="empty">Nothing has been recorded yet. Changes to vendors and projects appear here.</p>}
        rowKey={(row) => row.id}
        renderRows={ActivityRows}
      />
      <FeedPanel<UpdatedProject>
        id="feed-updated"
        title="Recently updated projects"
        url="/api/dashboard/feeds/recently-updated"
        empty={<div className="empty-box"><p className="empty">No project has been changed yet. Projects appear here as they are worked on.</p><a className="button secondary" href="#/projects?add=1">Add a project</a></div>}
        rowKey={(row) => row.id}
        renderRows={UpdatedRows}
      />
    </div>
  );
}

// ---------------------------------------------------------------- page

// Screenshot 122724: "Good morning, <first name>", by the time of day in India Standard Time.
function greeting(name: string): string {
  const hour = Number(new Intl.DateTimeFormat('en-GB', { hour: 'numeric', hourCycle: 'h23', timeZone: 'Asia/Kolkata' }).format(new Date()));
  const part = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening';
  return `Good ${part}, ${name.trim().split(/\s+/)[0]}`;
}

function useLoad<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const load = () => {
    setError('');
    api<T>(url).then(setData).catch((caught: Error) => setError(caught.message));
  };
  useEffect(load, [url]);
  return { data, error, load };
}

export function Dashboard({ name }: { name?: string } = {}) {
  const dashboard = useLoad<DashboardData>('/api/dashboard');
  const summary = useLoad<Summary>('/api/dashboard/summary');
  const overview = useLoad<Overview>('/api/dashboard/overview');
  const data = dashboard.data;

  return (
    <section className="grid dashboard">
      <header className="page-header">
        <div className="page-title">
          {data ? <p className="eyebrow">Today · {formatDate(data.today)} · India Standard Time</p> : null}
          <h1>{name ? greeting(name) : 'Dashboard'}</h1>
        </div>
        <div className="page-actions">
          <a className="button" href="#/vendors?add=1">Add vendor</a>
          <a className="button primary" href="#/projects?add=1">Add project</a>
        </div>
      </header>
      {summary.error ? <LoadFailure message={summary.error} onRetry={summary.load} /> : null}
      {overview.error ? <LoadFailure message={overview.error} onRetry={overview.load} /> : null}
      <MetricStrip summary={summary.data} overview={overview.data?.counts ? overview.data : null} />
      <div className="command-grid">
        {data ? <AttentionWorkspace data={data} /> : dashboard.error ? <LoadFailure message={dashboard.error} onRetry={dashboard.load} /> : <Skeleton label="Loading dashboard" rows={6} />}
        <Portfolio summary={summary.data} overview={overview.data?.counts ? overview.data : null} />
      </div>
      <div className="section-line feeds-heading">
        <h2>Latest across the firm</h2>
        <span className="muted">Each panel scrolls on its own and loads older records as you reach its end</span>
      </div>
      <BottomPanels />
    </section>
  );
}
