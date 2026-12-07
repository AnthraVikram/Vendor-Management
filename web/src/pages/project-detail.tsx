import { FormEvent, useEffect, useRef, useState } from 'react';
import { api } from '../api/client';
import { ClientFinanceArea } from './client-finance/area';
import { DocumentsSection } from './documents-section';
import { HistoryPanel } from './history-panel';
import { ProjectSections, RemovedSection, Section } from './project-sections';
import { boardHref, ProjectBoard, type BoardData, type BoardView } from './project-board';
import { inr } from './client-finance/money';
import { ProgressCue } from '../ui/progress-cue';
import { ApiError } from '../api/client';
import { ArchivedBadge, AssignmentStatusBadge, HealthBadge, ProjectStatusBadge, StatusPill } from '../badges';
import { ResponsibleMilestones, type ResponsibleMilestone } from '../ui/responsible-milestones';
import { formatDate, formatDateTime } from '../time';
import { Skeleton } from '../ui/skeleton';
import { notify } from '../notify';
import { ConfirmDialog } from '../ui/confirm-dialog';
import { useUnsavedGuard } from '../ui/unsaved-guard';
import { LoadFailure } from '../ui/load-failure';

interface LinkRow {
  id: string;
  vendor_id: string;
  vendor_name: string;
  vendor_archived: boolean;
  vendor_phone?: string;
  vendor_contact_person?: string | null;
  vendor_categories?: { id: string; name: string }[];
  assignment_status?: string;
  // VM-004-FR-007: the milestones this vendor is responsible for on the project.
  responsible_milestones?: ResponsibleMilestone[];
  role_on_project: string | null;
  scope_of_work: string | null;
  note: string | null;
}
// A removed assignment, kept read-only for history (Feature 004 FR-013). It has no status and no actions.
interface PastVendorRow {
  id: string;
  vendor_id: string;
  vendor_name: string;
  vendor_archived: boolean;
  role_on_project: string | null;
  scope_of_work: string | null;
  note: string | null;
  removed_at: string;
  removed_by: { id: string; name: string };
}
interface ScheduleRow {
  id: string;
  vendor_id: string;
  // VM-002 FR-041: the milestone the work is for; null only on a legacy schedule that could not be matched.
  milestone?: { id: string; name: string } | null;
  task: string;
  work_date: string;
  start_time: string;
  end_time: string;
  required_team_size: number;
  pricing_mode: string;
  conflicts: { id: string; task: string; project_name: string }[];
}
// VM-004-FR-018: an open milestone with its VM-002 figures, nearest target date first.
interface UpcomingMilestone { id: string; name: string; target_date: string; status: string; progress: { done: number; total: number; percent: number }; overdue_days: number | null; responsible_kind: string; vendors: { id: string; name: string; archived: boolean }[] }
interface ProjectDetailData {
  id: string;
  name: string;
  status: string;
  archived: boolean;
  client_name?: string | null;
  site_location?: string | null;
  description?: string | null;
  start_date?: string | null;
  expected_completion_date?: string | null;
  health?: string;
  progress?: { done: number; total: number };
  overdue_count?: number;
  upcoming?: UpcomingMilestone[];
  completed_on?: string | null;
  links: LinkRow[];
  past_links?: PastVendorRow[];
  schedules: ScheduleRow[];
  // Feature 005: absent on responses from before the sections API, so the page still renders.
  sections?: Section[];
  removed_sections?: RemovedSection[];
  sections_version?: string;
}
interface VendorOption { id: string; name: string }
interface Person { id: string; name: string }
interface PriceEntry { id: string; amount: string; kind: string; created_at: string; author: Person }
interface FileEntry {
  id: string;
  original_filename: string;
  archived: boolean;
  created_at: string;
  author: Person;
  archived_at: string | null;
  archived_by: Person | null;
}
interface SchedulePricingData {
  pricing_mode: string;
  current_price: { amount: string } | null;
  price_history: PriceEntry[];
  current_file: { id: string; original_filename: string } | null;
  file_history: FileEntry[];
}

function SchedulePricing({ scheduleId, version, onChanged }: { scheduleId: string; version: number; onChanged: () => void }) {
  const [pricing, setPricing] = useState<SchedulePricingData | null>(null);
  const [error, setError] = useState('');

  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    api<SchedulePricingData>(`/api/schedules/${scheduleId}`).then(setPricing).catch((caught: Error) => setError(caught.message));
  }, [scheduleId, version, attempt]);

  async function clear(path: 'price/clear' | 'costing-sheet/clear') {
    setError('');
    try {
      setPricing(await api<SchedulePricingData>(`/api/schedules/${scheduleId}/${path}`, { method: 'POST' }));
      onChanged();
    } catch (caught) {
      setError(caught instanceof Error ? caught.message : 'Could not clear the pricing method');
    }
  }

  if (!pricing) return error ? <LoadFailure message={error} onRetry={() => { setError(''); setAttempt((count) => count + 1); }} /> : <Skeleton label="Loading pricing" rows={2} />;
  return (
    <div className="grid schedule-pricing">
      <div className="pricing-current">
        {pricing.current_price ? <p className="pricing-value">Fixed price: {pricing.current_price.amount}</p> : null}
        {pricing.current_file ? (
          <p className="pricing-value">
            Costing sheet: {pricing.current_file.original_filename}{' '}
            <a href={`/api/schedules/${scheduleId}/costing-sheets/${pricing.current_file.id}`}>Open costing sheet</a>
          </p>
        ) : null}
        {!pricing.current_price && !pricing.current_file ? <span className="status-badge tone-neutral">Unpriced</span> : null}
        {pricing.pricing_mode === 'FIXED' ? <button type="button" className="secondary small" onClick={() => clear('price/clear')}>Clear price</button> : null}
        {pricing.pricing_mode === 'FILE' ? <button type="button" className="secondary small" onClick={() => clear('costing-sheet/clear')}>Clear costing sheet</button> : null}
      </div>
      {pricing.price_history.length > 0 ? (
        <ul className="records meta pricing-history" aria-label="Price history">
          {pricing.price_history.map((entry) => (
            <li key={entry.id}>{entry.amount} · {entry.kind.toLowerCase()} · {entry.author.name} · {formatDate(entry.created_at)}</li>
          ))}
        </ul>
      ) : null}
      {pricing.file_history.length > 0 ? (
        <ul className="records meta pricing-history" aria-label="Costing sheet history">
          {pricing.file_history.map((file) => (
            <li key={file.id}>
              <a href={`/api/schedules/${scheduleId}/costing-sheets/${file.id}`}>{file.original_filename}</a> · {file.author.name} · {formatDate(file.created_at)}
              {file.archived && file.archived_by && file.archived_at ? ` · cleared or replaced by ${file.archived_by.name} · ${formatDate(file.archived_at)}` : ''}
            </li>
          ))}
        </ul>
      ) : null}
      {error ? <p className="error form-error" role="alert">{error}</p> : null}
    </div>
  );
}

export function ScheduleForm({ projectId, vendors, milestones, onSaved }: { projectId: string; vendors: VendorOption[]; milestones: VendorOption[]; onSaved: () => void }) {
  const [vendorId, setVendorId] = useState(vendors[0]?.id ?? '');
  const [milestoneId, setMilestoneId] = useState(milestones[0]?.id ?? '');
  const [task, setTask] = useState('');
  const [date, setDate] = useState('');
  const [start, setStart] = useState('09:00');
  const [end, setEnd] = useState('12:00');
  const [teamSize, setTeamSize] = useState('2');
  const [message, setMessage] = useState('');

  async function submit(event: FormEvent) {
    event.preventDefault();
    const saved = await api<{ conflicts: { task: string }[] }>(`/api/projects/${projectId}/schedules`, {
      method: 'POST',
      body: JSON.stringify({
        vendor_id: vendorId,
        milestone_id: milestoneId,
        task,
        work_date: date,
        start_time: start,
        end_time: end,
        required_team_size: Number(teamSize),
      }),
    });
    setMessage(saved.conflicts.length > 0 ? `Saved with ${saved.conflicts.length} conflict(s).` : 'Saved.');
    onSaved();
  }

  return (
    <form className="card form-2col" aria-label="Schedule form" onSubmit={submit}>
      <h3 className="span-2">Schedule work</h3>
      <label>
        Vendor
        <select value={vendorId} onChange={(event) => setVendorId(event.target.value)}>
          {vendors.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.name}</option>)}
        </select>
      </label>
      <label>
        Milestone
        <select value={milestoneId} onChange={(event) => setMilestoneId(event.target.value)}>
          {milestones.length === 0 ? <option value="">Add a milestone on the Board first</option> : null}
          {milestones.map((milestone) => <option key={milestone.id} value={milestone.id}>{milestone.name}</option>)}
        </select>
      </label>
      <label>Task<input aria-label="Task" value={task} onChange={(event) => setTask(event.target.value)} /></label>
      <label>Date<input aria-label="Date" type="date" value={date} onChange={(event) => setDate(event.target.value)} /></label>
      <label>Start<input aria-label="Start" value={start} onChange={(event) => setStart(event.target.value)} /></label>
      <label>End<input aria-label="End" value={end} onChange={(event) => setEnd(event.target.value)} /></label>
      <label>Team size<input aria-label="Team size" inputMode="numeric" value={teamSize} onChange={(event) => setTeamSize(event.target.value)} /></label>
      <div className="form-actions">
        <button type="submit">Save schedule</button>
        {message ? <p role="status">{message}</p> : null}
      </div>
    </form>
  );
}

function NotSet() {
  return <span className="muted">Not set</span>;
}

// VM-004 Overview tab (FR-018; approved T024-H, SET-32). The header facts line and the SET-30 side column already show
// completion date, progress, milestones completed and the overdue count, so the tab repeats none of them. It adds the
// start date, the completion date once Completed (VM-001-FR-055), the description and the next milestones on a dated
// path with a Today marker. A dated list, not a Gantt view; no task dates; no after-completion notice (SET-31).
const MILESTONE_STATUS: Record<string, string> = { NOT_STARTED: 'Not Started', IN_PROGRESS: 'In Progress', COMPLETED: 'Completed' };

function todayInIndia(): string {
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Kolkata', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

function responsibleOf(milestone: UpcomingMilestone) {
  if (milestone.responsible_kind === 'FIRM_TEAM') return 'Firm team';
  if (milestone.vendors.length === 0) return 'No responsible party';
  return milestone.vendors.map((vendor, index) => (
    // Spec edge case: an archived responsible vendor is still shown, marked archived.
    <span key={vendor.id}>{index > 0 ? ', ' : ''}<a href={`#/vendors/${vendor.id}`}>{vendor.name}</a>{vendor.archived ? <> <ArchivedBadge /></> : null}</span>
  ));
}

function ProjectOverview({ project }: { project: ProjectDetailData }) {
  const upcoming = project.upcoming ?? [];
  const today = todayInIndia();
  const todayAt = upcoming.findIndex((milestone) => milestone.target_date >= today);
  const markerAt = todayAt === -1 ? upcoming.length : todayAt;
  return (
    <section className="section overview-tab" aria-labelledby="project-overview-heading">
      <h2 id="project-overview-heading" className="visually-hidden">Overview</h2>
      <div className="card overview-details">
        <dl className="facts overview-facts">
          <div className="fact"><dt>Start date</dt><dd>{project.start_date ? formatDate(project.start_date) : <NotSet />}</dd></div>
          {project.status === 'COMPLETED' ? (
            <div className="fact"><dt>Completed on</dt><dd>{project.completed_on ? formatDate(project.completed_on) : 'Completed'}</dd></div>
          ) : null}
          <div className="fact overview-description"><dt>Description</dt><dd>{project.description || <NotSet />}</dd></div>
        </dl>
      </div>
      <section className="card milestone-path-card" aria-labelledby="next-milestones-heading">
        <div className="section-line">
          <h3 id="next-milestones-heading">Next milestones</h3>
          <span className="muted">Up to 5 open milestones, nearest target date first</span>
          <a href={`#/projects/${project.id}?tab=board`}>Open board</a>
        </div>
        {upcoming.length > 0 ? (
          <ol className="milestone-path" aria-label="Upcoming milestones">
            {upcoming.map((milestone, index) => (
              <li key={milestone.id} className={`path-stop${milestone.overdue_days !== null ? ' is-overdue' : milestone.status === 'IN_PROGRESS' ? ' is-underway' : ''}${index === markerAt ? ' after-today' : ''}`}>
                {index === markerAt ? <p className="today-marker">Today · {formatDate(today)}</p> : null}
                <div className="path-top">
                  <a href={`#/projects/${project.id}?tab=board&milestone=${milestone.id}`}>{milestone.name}</a>
                  <StatusPill status={milestone.status} label={MILESTONE_STATUS[milestone.status] ?? milestone.status} context="Milestone status" />
                  {milestone.overdue_days !== null ? <StatusPill status="OVERDUE" label={`Overdue ${milestone.overdue_days} ${milestone.overdue_days === 1 ? 'day' : 'days'}`} /> : null}
                  <span className="path-date">Target date <strong>{formatDate(milestone.target_date)}</strong></span>
                </div>
                <div className="path-meta">
                  <span>{responsibleOf(milestone)}</span>
                  <span className="path-tasks">
                    {milestone.progress.done} of {milestone.progress.total} tasks done
                    <span className="progress-bar" aria-hidden="true"><span style={{ width: `${milestone.progress.percent}%` }} /></span>
                  </span>
                </div>
              </li>
            ))}
            {markerAt === upcoming.length ? <li className="path-stop path-today-end"><p className="today-marker">Today · {formatDate(today)}</p></li> : null}
          </ol>
        ) : (
          <p className="empty">No open milestones with a target date. <a href={`#/projects/${project.id}?tab=board`}>Open the board</a> to add one.</p>
        )}
      </section>
    </section>
  );
}

// Every project field (Feature 001 FR-023, task T078) plus the two Feature 004 dates.
function EditProjectForm({ project, onSaved }: { project: ProjectDetailData; onSaved: () => void }) {
  const [name, setName] = useState(project.name);
  const [clientName, setClientName] = useState(project.client_name ?? '');
  const [siteLocation, setSiteLocation] = useState(project.site_location ?? '');
  const [description, setDescription] = useState(project.description ?? '');
  const [status, setStatus] = useState(project.status);
  const [startDate, setStartDate] = useState(project.start_date ?? '');
  const [expectedCompletionDate, setExpectedCompletionDate] = useState(project.expected_completion_date ?? '');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [message, setMessage] = useState('');
  // Feature 005 FR-007: typed changes not yet saved keep the person from leaving without a warning.
  const dirty =
    name !== project.name ||
    clientName !== (project.client_name ?? '') ||
    siteLocation !== (project.site_location ?? '') ||
    description !== (project.description ?? '') ||
    status !== project.status ||
    startDate !== (project.start_date ?? '') ||
    expectedCompletionDate !== (project.expected_completion_date ?? '');
  useUnsavedGuard(dirty);

  async function save(event: FormEvent) {
    event.preventDefault();
    setFields({});
    setMessage('');
    try {
      await api(`/api/projects/${project.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          name,
          client_name: clientName,
          site_location: siteLocation,
          description,
          status,
          start_date: startDate || null,
          expected_completion_date: expectedCompletionDate || null,
        }),
      });
      notify('Project updated');
      onSaved();
    } catch (caught) {
      if (caught instanceof ApiError && caught.body.fields) setFields(caught.body.fields);
      else setMessage(caught instanceof Error ? caught.message : 'Could not save the project.');
    }
  }

  return (
    <form className="card form-2col" onSubmit={save} aria-label="Edit project">
      <h3 className="span-2">Edit project</h3>
      <fieldset className="form-section span-2">
        <legend>Basics</legend>
        <label>Name<input value={name} onChange={(event) => setName(event.target.value)} aria-invalid={Boolean(fields.name)} /></label>
        <label>
          Status
          <select value={status} onChange={(event) => setStatus(event.target.value)}>
            <option value="PLANNED">Planned</option>
            <option value="ACTIVE">Active</option>
            <option value="ON_HOLD">On hold</option>
            <option value="COMPLETED">Completed</option>
          </select>
        </label>
        {fields.name ? <span className="error field-error">{fields.name}</span> : null}
        <label className="span-2">Description<input value={description} onChange={(event) => setDescription(event.target.value)} /></label>
      </fieldset>
      <fieldset className="form-section span-2">
        <legend>Client</legend>
        <label>Client name<input value={clientName} onChange={(event) => setClientName(event.target.value)} /></label>
        <label>Site location<input value={siteLocation} onChange={(event) => setSiteLocation(event.target.value)} /></label>
      </fieldset>
      <fieldset className="form-section span-2">
        <legend>Dates</legend>
        <div className="field">
          <label>Start date<input type="date" value={startDate} onChange={(event) => setStartDate(event.target.value)} aria-invalid={Boolean(fields.start_date)} /></label>
          {fields.start_date ? <span className="error field-error">{fields.start_date}</span> : null}
        </div>
        <div className="field">
          <label>
            Expected completion date
            <input type="date" value={expectedCompletionDate} onChange={(event) => setExpectedCompletionDate(event.target.value)} aria-invalid={Boolean(fields.expected_completion_date)} />
          </label>
          {fields.expected_completion_date ? <span className="error field-error">{fields.expected_completion_date}</span> : null}
        </div>
      </fieldset>
      <div className="form-actions">
        <button type="submit">Save changes</button>
      </div>
      {message ? <p className="error form-error" role="alert">{message}</p> : null}
    </form>
  );
}

// onTitle passes the project's name to the breadcrumbs (Feature 005 FR-038).
// VM-005-FR-013 (T011): the project's areas as labelled tabs under a summary header. The tab is part of the address
// (`?tab=`), so it survives a reload and can be linked to. VM-002 (FR-018, SET-17, SET-29) adds the Board as the first
// and default tab; the former Timeline tab is now the Board's List and timeline view with its earlier records, so an
// old link to the Timeline tab or to a timeline item opens that view.
const AREAS = [
  ['board', 'Board'],
  ['overview', 'Overview'],
  ['sections', 'Sections'],
  ['vendors', 'Vendors'],
  ['schedules', 'Schedules'],
  ['finance', 'Client finance'],
  ['documents', 'Documents'],
  ['history', 'History'],
] as const;
export type ProjectArea = (typeof AREAS)[number][0];

export function projectArea(tab?: string, _itemId?: string): ProjectArea {
  return AREAS.find(([area]) => area === tab)?.[0] ?? 'board';
}

type FinanceSummary = { summary: { approved_amount: string | null; verified_receipts: string; outstanding: string | null; overpaid: string | null } };

// VM-002 (SET-30, approved mock-ups A to G): the project side column. Progress and counts are derived from tasks
// (FR-030, SET-18); "All tasks done" changes no status (VM-005-FR-028). Client finance shows VM-006's own figures.
function ProjectSide({ project, board }: { project: ProjectDetailData; board: BoardData | null }) {
  const [finance, setFinance] = useState<FinanceSummary['summary'] | null>(null);
  useEffect(() => {
    api<FinanceSummary>(`/api/projects/${project.id}/client-finance`).then((body) => setFinance(body.summary)).catch(() => setFinance(null));
  }, [project.id]);
  const statusWords: Record<string, string> = { NOT_STARTED: 'Not Started', IN_PROGRESS: 'In Progress', DONE: 'Done' };
  return (
    <aside className="project-side" aria-label="Project summary">
      <section className="card side-card" aria-labelledby="side-progress-heading">
        <div className="side-progress-head">
          <h2 id="side-progress-heading">Project progress</h2>
          {board ? <strong className="side-percent">{board.progress.percent}%</strong> : null}
        </div>
        {board ? (
          board.progress.total > 0 ? <ProgressCue done={board.progress.done} total={board.progress.total} /> : <p className="muted">No tasks yet</p>
        ) : <Skeleton label="Loading progress" rows={1} />}
        {board ? <p className="meta">{board.summary.milestones_completed} of {board.summary.milestones_total} milestones completed</p> : null}
      </section>
      <section className="card side-card" aria-labelledby="side-glance-heading">
        <h2 id="side-glance-heading">At a glance</h2>
        <dl className="project-summary">
          <div className="kv"><dt>Completion</dt><dd>{project.expected_completion_date ? formatDate(project.expected_completion_date) : <NotSet />}</dd></div>
          <div className="kv"><dt>Overdue milestones</dt><dd>{board ? board.summary.overdue_milestones : '…'}</dd></div>
          <div className="kv"><dt>Total tasks</dt><dd>{board ? board.summary.tasks_total : '…'}</dd></div>
          <div className="kv"><dt>Completed tasks</dt><dd>{board ? board.summary.tasks_done : '…'}</dd></div>
        </dl>
      </section>
      <section className="card side-card" aria-labelledby="side-finance-heading">
        <h2 id="side-finance-heading">Client finance</h2>
        <dl className="project-summary">
          <div className="kv"><dt>Approved amount</dt><dd>{finance?.approved_amount ? inr(finance.approved_amount) : <NotSet />}</dd></div>
          <div className="kv"><dt>Received, verified</dt><dd>{finance ? inr(finance.verified_receipts) : '…'}</dd></div>
          <div className="kv"><dt>{finance?.overpaid ? 'Overpaid' : 'Outstanding'}</dt><dd>{finance?.overpaid ? inr(finance.overpaid) : finance?.outstanding ? inr(finance.outstanding) : <NotSet />}</dd></div>
        </dl>
        <a className="button secondary" href={`#/projects/${project.id}?tab=finance`}>Open finance</a>
      </section>
      <section className="card side-card" aria-labelledby="side-recent-heading">
        <h2 id="side-recent-heading">Recent changes</h2>
        {board && board.recent_changes.length > 0 ? (
          <ul className="records record-rows">
            {board.recent_changes.map((change) => (
              <li key={change.id}>{change.created_by.name} moved “{change.task.name}” to {statusWords[change.new_status]} · {formatDateTime(change.created_at)}</li>
            ))}
          </ul>
        ) : <p className="empty">{board ? 'No task has moved yet.' : 'Loading'}</p>}
      </section>
    </aside>
  );
}

export function ProjectDetail({ id, itemId, tab, view, milestoneId, taskId, onTitle }: { id: string; itemId?: string; tab?: string; view?: string; milestoneId?: string; taskId?: string; onTitle?: (name: string) => void }) {
  const area = projectArea(tab, itemId);
  // An old Timeline link, or a link to a timeline item, opens the List and timeline view with its earlier records.
  const legacyLink = tab === 'timeline' || Boolean(itemId);
  const boardView: BoardView = view === 'list' || legacyLink ? 'list' : 'board';
  const [project, setProject] = useState<ProjectDetailData | null>(null);
  const [board, setBoard] = useState<BoardData | null>(null);
  const [boardError, setBoardError] = useState('');
  const [vendors, setVendors] = useState<VendorOption[]>([]);
  const [vendorId, setVendorId] = useState('');
  const [role, setRole] = useState('');
  const [scope, setScope] = useState('');
  const [note, setNote] = useState('');
  const [price, setPrice] = useState('');
  const [scheduleId, setScheduleId] = useState('');
  const [version, setVersion] = useState(0);
  const [error, setError] = useState('');

  function loadBoard() {
    api<BoardData>(`/api/projects/${id}/board`).then((row) => {
      // A board answer without its figures is a failed load of that part only (VM-005 partial failure).
      if (!row || !row.progress || !Array.isArray(row.milestones)) throw new Error('The board could not be loaded.');
      setBoard(row);
      setBoardError('');
    }).catch((caught: Error) => setBoardError(caught.message));
  }

  function load() {
    loadBoard();
    api<ProjectDetailData>(`/api/projects/${id}`).then((row) => {
      setProject(row);
      onTitle?.(row.name);
      setVersion((current) => current + 1);
      setScheduleId((current) => current || row.schedules[0]?.id || '');
    }).catch((caught: Error) => setError(caught.message));
  }

  useEffect(() => {
    load();
    api<VendorOption[]>('/api/vendors').then(setVendors).catch((caught: Error) => setError(caught.message));
  }, [id]);

  async function addLink(event: FormEvent) {
    event.preventDefault();
    await api(`/api/projects/${id}/links`, {
      method: 'POST',
      body: JSON.stringify({ vendor_id: vendorId, role_on_project: role, scope_of_work: scope, note }),
    });
    notify('Vendor assigned to project');
    load();
  }

  // Feature 005 FR-043: removing a vendor from the project asks first.
  const [removingLink, setRemovingLink] = useState<LinkRow | null>(null);
  const vendorsHeading = useRef<HTMLHeadingElement>(null);

  async function removeLink(linkId: string) {
    await api(`/api/links/${linkId}`, { method: 'DELETE' });
    notify('Vendor removed from project');
    // The removed vendor's button goes with its card, so focus would fall to the page (NFR-003, T048 O1).
    vendorsHeading.current?.focus();
    load();
  }

  async function savePrice(event: FormEvent) {
    event.preventDefault();
    await api(`/api/schedules/${scheduleId}/price`, { method: 'PUT', body: JSON.stringify({ amount: price }) });
    setPrice('');
    load();
  }

  async function upload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const data = new FormData(event.currentTarget);
    await api(`/api/schedules/${scheduleId}/costing-sheet`, { method: 'POST', body: data });
    load();
  }

  // Feature 005 FR-028: archiving asks first and explains nothing is deleted; restoring does not ask.
  const [confirmArchive, setConfirmArchive] = useState(false);

  async function setArchived(archived: boolean) {
    await api(`/api/projects/${id}/${archived ? 'archive' : 'restore'}`, { method: 'POST' });
    notify(archived ? 'Project archived' : 'Project restored');
    load();
  }

  if (!project) return error ? <LoadFailure message={error} onRetry={() => { setError(''); load(); }} /> : <Skeleton label="Loading project" rows={6} />;
  const vendorName = (vendorIdOfSchedule: string) => project.links.find((link) => link.vendor_id === vendorIdOfSchedule)?.vendor_name;
  return (
    <section className="grid">
      <header className="page-header">
        <div className="page-title">
          <h1>{project.name}</h1>
          {/* Screenshot 123028: one line of facts under the title. */}
          <p className="page-subtitle">{[
            project.client_name,
            project.site_location,
            project.expected_completion_date ? `Completion ${formatDate(project.expected_completion_date)}` : null,
            // VM-002 (approved mock-ups): derived progress facts from the board (FR-030, FR-033).
            board && board.progress.total > 0 ? `${board.progress.percent}% done` : null,
            board && board.summary.milestones_total > 0 ? `${board.summary.milestones_completed} of ${board.summary.milestones_total} milestones completed` : null,
            board && board.summary.overdue_milestones > 0 ? `${board.summary.overdue_milestones} overdue` : null,
          ].filter(Boolean).join(' · ') || 'No client, site or completion date yet'}</p>
        </div>
        <div className="page-actions">
          <ProjectStatusBadge status={project.status} />
          {/* The project's health (VM-004), shown beside its status as in the approved mock-ups (SET-29). */}
          {project.health ? <HealthBadge health={project.health} /> : null}
          {project.archived ? <ArchivedBadge /> : null}
          <button type="button" className={project.archived ? 'secondary' : 'danger'} onClick={() => (project.archived ? setArchived(false) : setConfirmArchive(true))}>
            {project.archived ? 'Restore project' : 'Archive project'}
          </button>
        </div>
      </header>
      {project.archived ? <p className="notice archived-note">Archived records are kept and can be restored.</p> : null}
      <ConfirmDialog
        open={confirmArchive}
        title={`Archive ${project.name}?`}
        message="It will be hidden from active lists. Nothing is deleted: its sections, vendors, milestones and tasks, documents and history stay, and it can be restored at any time."
        confirmLabel="Archive project"
        danger
        onCancel={() => setConfirmArchive(false)}
        onConfirm={() => {
          setConfirmArchive(false);
          setArchived(true);
        }}
      />

      <nav className="project-tabs" aria-label="Project areas">
        {AREAS.map(([key, label]) => (
          <a key={key} href={`#/projects/${id}?tab=${key}`} aria-current={area === key ? 'page' : undefined}>{label}</a>
        ))}
      </nav>
      <div className="project-body">
      <div className="project-main">

      {area === 'board' ? (
        board ? (
          <ProjectBoard
            projectId={id}
            board={board}
            linked={project.links.map((link) => ({ id: link.vendor_id, name: link.vendor_name, archived: link.vendor_archived }))}
            view={boardView}
            milestoneId={milestoneId}
            taskId={taskId}
            earlierOpen={legacyLink}
            highlightItemId={itemId}
            onChanged={load}
          />
        ) : boardError ? <LoadFailure message={boardError} onRetry={loadBoard} /> : <Skeleton label="Loading board" rows={6} />
      ) : null}

      {area === 'overview' ? (
        <>
          <ProjectOverview project={project} />
          {/* Keyed by the load count, so the form shows the saved values after every reload. */}
          <EditProjectForm key={version} project={project} onSaved={load} />
        </>
      ) : null}

      {area === 'sections' ? <ProjectSections
        project={{ ...project, sections: project.sections ?? [], removed_sections: project.removed_sections ?? [], sections_version: project.sections_version ?? '' }}
        vendors={vendors}
        onChanged={load}
      /> : null}

      {area === 'vendors' ? (
      <>
      <section className="section" aria-labelledby="project-vendors-heading">
        <div className="section-heading">
          <div>
            <h2 id="project-vendors-heading" ref={vendorsHeading} tabIndex={-1}>Vendors</h2>
            <span className="count-badge">{project.links.length}</span>
          </div>
          <p>Vendors working on this project</p>
        </div>
        {project.links.length > 0 ? (
          <div className="card-list">
            {project.links.map((link) => (
              <article className={`card grid vendor-card${link.vendor_archived ? ' is-archived' : ''}`} key={link.id}>
                <div className="card-heading">
                  <p><strong><a href={`#/vendors/${link.vendor_id}`}>{link.vendor_name}</a></strong></p>
                  {link.vendor_archived ? <ArchivedBadge /> : null}
                  {link.assignment_status ? <AssignmentStatusBadge status={link.assignment_status} /> : null}
                </div>
                <dl className="facts">
                  <div className="fact"><dt>Phone</dt><dd>{link.vendor_phone ?? <span className="muted">Not set</span>}</dd></div>
                  <div className="fact"><dt>Contact person</dt><dd>{link.vendor_contact_person || <span className="muted">No contact person</span>}</dd></div>
                  <div className="fact"><dt>Categories</dt><dd>{(link.vendor_categories ?? []).map((category) => category.name).join(', ')}</dd></div>
                </dl>
                {link.role_on_project || link.scope_of_work || link.note ? (
                  <p className="meta">{[link.role_on_project, link.scope_of_work, link.note].filter(Boolean).join(' · ')}</p>
                ) : null}
                <ResponsibleMilestones projectId={project.id} milestones={link.responsible_milestones} />
                <button type="button" className="danger small" onClick={() => setRemovingLink(link)}>Remove from project</button>
              </article>
            ))}
          </div>
        ) : <p className="empty">No vendors are assigned to this project yet</p>}
        <ConfirmDialog
          open={removingLink !== null}
          title={`Remove ${removingLink?.vendor_name ?? ''} from ${project.name}?`}
          // VM-005-FR-020: the removal's actual consequence today (links route); VM-004 restates it for milestones.
          message={`${removingLink?.vendor_name ?? ''} will be taken off this project and off every section of it. Its schedules on this project are archived and it stops being responsible for its milestones (other vendors stay). Nothing is deleted: the assignment is kept under Past vendors with its history.`}
          confirmLabel="Remove from project"
          danger
          onCancel={() => setRemovingLink(null)}
          onConfirm={() => {
            const link = removingLink!;
            setRemovingLink(null);
            removeLink(link.id);
          }}
        />
        <form className="card form-2col" onSubmit={addLink} aria-label="Assign a vendor">
          <h3 className="span-2">Assign a vendor</h3>
          <label>
            Vendor
            <select value={vendorId} onChange={(event) => setVendorId(event.target.value)}>
              <option value="">Choose</option>
              {vendors.map((vendor) => <option key={vendor.id} value={vendor.id}>{vendor.name}</option>)}
            </select>
          </label>
          <label>Role<input value={role} onChange={(event) => setRole(event.target.value)} /></label>
          <label>Scope<input value={scope} onChange={(event) => setScope(event.target.value)} /></label>
          <label>Note<input value={note} onChange={(event) => setNote(event.target.value)} /></label>
          <div className="form-actions">
            <button type="submit">Assign vendor</button>
          </div>
        </form>
      </section>

      <section className="section" aria-labelledby="project-past-vendors-heading">
        <div className="section-heading">
          <div><h2 id="project-past-vendors-heading">Past vendors</h2></div>
          <p>Vendors removed from this project. Kept for reference and cannot be changed.</p>
        </div>
        {(project.past_links ?? []).length > 0 ? (
          <ul className="card-list plain-list">
            {(project.past_links ?? []).map((link) => (
              <li className="card grid past-card" key={link.id}>
                <div className="card-heading">
                  <p><strong><a href={`#/vendors/${link.vendor_id}`}>{link.vendor_name}</a></strong></p>
                  {link.vendor_archived ? <ArchivedBadge /> : null}
                </div>
                {link.role_on_project || link.scope_of_work || link.note ? (
                  <p className="meta">{[link.role_on_project, link.scope_of_work, link.note].filter(Boolean).join(' · ')}</p>
                ) : null}
                <p className="meta">Removed by {link.removed_by.name} on {formatDateTime(link.removed_at)}</p>
              </li>
            ))}
          </ul>
        ) : <p className="empty">No past vendors</p>}
      </section>
      </>
      ) : null}

      {area === 'schedules' ? (
      <div className="section">
        <div className="section-heading">
          <div>
            <h2>Schedules</h2>
            <span className="count-badge">{project.schedules.length}</span>
          </div>
          <p>Booked work and how each task is priced</p>
        </div>
        {project.schedules.length > 0 ? (
          <div className="card-list">
            {project.schedules.map((schedule) => (
              <article className={`card grid schedule-card${schedule.conflicts.length > 0 ? ' has-conflict' : ''}`} key={schedule.id} aria-label={`Schedule ${schedule.task}`}>
                <div className="schedule-head">
                  <h3>{schedule.task}</h3>
                  {vendorName(schedule.vendor_id) ? <p className="meta">{vendorName(schedule.vendor_id)}</p> : null}
                  {schedule.milestone ? <p className="meta">Milestone: <a href={boardHref(id, { milestone: schedule.milestone.id })}>{schedule.milestone.name}</a></p> : <p className="meta">No milestone (earlier schedule)</p>}
                </div>
                <ul className="schedule-facts" aria-label="When">
                  <li>{formatDate(schedule.work_date)}</li>
                  <li>{schedule.start_time}-{schedule.end_time}</li>
                  <li>team {schedule.required_team_size}</li>
                </ul>
                {schedule.conflicts.length > 0 ? <p className="notice notice-conflict">Conflicts with {schedule.conflicts.map((conflict) => `${conflict.task} (${conflict.project_name})`).join(', ')}</p> : null}
                <SchedulePricing scheduleId={schedule.id} version={version} onChanged={load} />
              </article>
            ))}
          </div>
        ) : <p className="empty">No schedules yet.</p>}
        <ScheduleForm key={board?.milestones.length ?? 0} projectId={id} vendors={project.links.map((link) => ({ id: link.vendor_id, name: link.vendor_name }))} milestones={(board?.milestones ?? []).map((row) => ({ id: row.id, name: row.name }))} onSaved={load} />
        <div className="two-up">
          <form className="card grid" onSubmit={savePrice} aria-label="Fixed price">
            <h3>Fixed price</h3>
            <label>
              Schedule
              <select value={scheduleId} onChange={(event) => setScheduleId(event.target.value)}>
                {project.schedules.map((schedule) => <option key={schedule.id} value={schedule.id}>{schedule.task}</option>)}
              </select>
            </label>
            <label>Amount<input inputMode="decimal" value={price} onChange={(event) => setPrice(event.target.value)} /></label>
            <div className="form-actions"><button type="submit">Save price</button></div>
          </form>
          <form className="card grid" onSubmit={upload} aria-label="Costing sheet">
            <h3>Costing sheet</h3>
            <p className="meta">Attach a spreadsheet or PDF to the schedule chosen under Fixed price.</p>
            <label className="dropzone">
              <span>Spreadsheet or PDF</span>
              <input name="file" type="file" aria-label="Costing sheet file" />
            </label>
            <div className="form-actions"><button type="submit">Attach file</button></div>
          </form>
        </div>
      </div>
      ) : null}
      {/* Feature 006 FR-043: the Client finance area replaces the Client advances section in place. */}
      {area === 'finance' ? <ClientFinanceArea projectId={id} version={version} /> : null}
      {area === 'documents' ? <DocumentsSection parent="projects" parentId={id} parentArchived={project.archived} /> : null}
      {area === 'history' ? (
        <div className="section">
          <div className="section-heading">
            <div><h2>History</h2></div>
            <p>Who created and changed this project</p>
          </div>
          <HistoryPanel target="project_id" id={id} label="Project history" />
        </div>
      ) : null}
      {error ? <p className="error form-error" role="alert">{error}</p> : null}
      </div>
      <ProjectSide project={project} board={board} />
      </div>
    </section>
  );
}
