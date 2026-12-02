import { FormEvent, useEffect, useRef, useState } from 'react';
import { api, ApiError } from '../api/client';
import { ArchivedBadge, StatusPill } from '../badges';
import { notify } from '../notify';
import { formatDate, formatDateTime } from '../time';
import {
  BoardColumns,
  StandaloneCard,
  milestoneStatusLabel,
  overdueLabel,
  responsibleText,
  taskStatusLabel,
  type BoardMilestone,
  type BoardTask,
  type TaskStatus,
  type VendorRef,
} from '../ui/board';
import { ConfirmDialog } from '../ui/confirm-dialog';
import { taskDoneMessage } from '../ui/progress-cue';
import { useUnsavedGuard } from '../ui/unsaved-guard';

// VM-002 Board tab (T013, T016, T019; SET-28 to SET-30; approved mock-ups A to G). The Board shows milestone cards by
// derived status with tasks inside; List and timeline shows the same milestones by target month. Both carry the
// read-only "Earlier timeline records". Status and progress are shown, never entered (FR-031).

type Person = { id: string; name: string };
type Named = { id: string; name: string };
export type TaskRow = BoardTask & { project_id: string; milestone_id: string | null; description: string | null; archived: boolean; responsible: { kind: BoardMilestone['responsible_kind']; vendors: VendorRef[] } };
export type MilestoneRow = Omit<BoardMilestone, 'tasks'> & { description: string | null; archived: boolean; tasks: TaskRow[] };
type RecordTarget = { level: 'PROJECT' | 'MILESTONE' | 'TASK'; milestone: Named | null; task: Named | null; earlier_record: Named | null };
type DelayRow = RecordTarget & { id: string; reason: string; created_at: string; created_by: Person };
type IssueRow = RecordTarget & { id: string; description: string; vendors: VendorRef[]; created_at: string; created_by: Person };
export type BoardData = {
  project: { id: string; name: string; status: string; archived: boolean; expected_completion_date: string | null };
  today: string;
  progress: { done: number; total: number; percent: number };
  summary: { milestones_total: number; milestones_completed: number; overdue_milestones: number; tasks_total: number; tasks_done: number };
  milestones: MilestoneRow[];
  archived_milestones: MilestoneRow[];
  standalone_tasks: TaskRow[];
  archived_tasks: (TaskRow & { milestone_name: string | null })[];
  recent_changes: { id: string; task: Named; old_status: TaskStatus | null; new_status: TaskStatus; created_at: string; created_by: Person }[];
  delays: DelayRow[];
  coordination_issues: IssueRow[];
};
export type LinkedVendor = { id: string; name: string; archived: boolean };
export type BoardView = 'board' | 'list';

export function boardHref(projectId: string, params: { view?: BoardView; milestone?: string; task?: string } = {}): string {
  const query = new URLSearchParams({ tab: 'board' });
  if (params.view === 'list') query.set('view', 'list');
  if (params.milestone) query.set('milestone', params.milestone);
  if (params.task) query.set('task', params.task);
  return `#/projects/${projectId}?${query.toString()}`;
}

function fieldErrors(caught: unknown): { fields: Record<string, string>; message: string } {
  if (caught instanceof ApiError) return { fields: caught.body.fields ?? {}, message: caught.body.fields ? '' : caught.message };
  return { fields: {}, message: caught instanceof Error ? caught.message : 'The action did not complete. Please try again.' };
}

// Shown after its field and linked by aria-describedby, so the message is read with the field but is not its name.
function FieldError({ id, message }: { id: string; message?: string }) {
  return message ? <span id={id} className="error field-error">{message}</span> : null;
}
const describedBy = (id: string, message?: string) => (message ? id : undefined);

// ---------- Forms ----------

function MilestoneForm({ projectId, milestone, onSaved, onCancel }: { projectId: string; milestone?: MilestoneRow; onSaved: (id: string) => void; onCancel: () => void }) {
  const [name, setName] = useState(milestone?.name ?? '');
  const [description, setDescription] = useState(milestone?.description ?? '');
  const [targetDate, setTargetDate] = useState(milestone?.target_date ?? '');
  const [errors, setErrors] = useState<{ fields: Record<string, string>; message: string }>({ fields: {}, message: '' });
  const first = useRef<HTMLInputElement>(null);
  const dirty = name !== (milestone?.name ?? '') || description !== (milestone?.description ?? '') || targetDate !== (milestone?.target_date ?? '');
  useUnsavedGuard(dirty);
  useEffect(() => first.current?.focus(), []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      const body = JSON.stringify({ name, description: description || null, target_date: targetDate || null });
      const saved = milestone
        ? await api<MilestoneRow>(`/api/milestones/${milestone.id}`, { method: 'PATCH', body })
        : await api<MilestoneRow>(`/api/projects/${projectId}/milestones`, { method: 'POST', body });
      notify(milestone ? 'Milestone saved' : `Milestone ${saved.name} added`);
      onSaved(saved.id);
    } catch (caught) {
      setErrors(fieldErrors(caught));
    }
  }

  return (
    <form className="card form-2col" aria-label={milestone ? 'Edit milestone' : 'Add milestone'} onSubmit={submit}>
      <h3 className="span-2">{milestone ? 'Edit milestone' : 'Add milestone'}</h3>
      <div className="field span-2">
        <label>Name<input ref={first} value={name} aria-invalid={Boolean(errors.fields.name)} aria-describedby={describedBy('milestone-name-error', errors.fields.name)} onChange={(event) => setName(event.target.value)} /></label>
        <FieldError id="milestone-name-error" message={errors.fields.name} />
      </div>
      <label className="span-2">Description<input value={description} onChange={(event) => setDescription(event.target.value)} /></label>
      <div className="field">
        <label>Target date<input type="date" value={targetDate} aria-invalid={Boolean(errors.fields.target_date)} aria-describedby={describedBy('milestone-date-error', errors.fields.target_date)} onChange={(event) => setTargetDate(event.target.value)} /></label>
        <FieldError id="milestone-date-error" message={errors.fields.target_date} />
      </div>
      <div className="form-actions span-2">
        <button type="submit">{milestone ? 'Save milestone' : 'Add milestone'}</button>
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      </div>
      {errors.message ? <p className="error form-error span-2" role="alert">{errors.message}</p> : null}
    </form>
  );
}

function TaskForm({ projectId, milestones, task, milestoneId, onSaved, onCancel }: { projectId: string; milestones: MilestoneRow[]; task?: TaskRow; milestoneId?: string | null; onSaved: () => void; onCancel: () => void }) {
  const start = task ? (task.milestone_id ?? '') : (milestoneId ?? '');
  const [name, setName] = useState(task?.name ?? '');
  const [description, setDescription] = useState(task?.description ?? '');
  const [milestone, setMilestone] = useState(start);
  const [errors, setErrors] = useState<{ fields: Record<string, string>; message: string }>({ fields: {}, message: '' });
  const first = useRef<HTMLInputElement>(null);
  useUnsavedGuard(name !== (task?.name ?? '') || description !== (task?.description ?? '') || milestone !== start);
  useEffect(() => first.current?.focus(), []);

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      const body = JSON.stringify({ name, description: description || null, milestone_id: milestone || null });
      if (task) await api(`/api/tasks/${task.id}`, { method: 'PATCH', body });
      else await api(`/api/projects/${projectId}/tasks`, { method: 'POST', body });
      notify(task ? 'Task saved' : `Task ${name.trim()} added`);
      onSaved();
    } catch (caught) {
      setErrors(fieldErrors(caught));
    }
  }

  return (
    <form className="card form-2col" aria-label={task ? 'Edit task' : 'Add task'} onSubmit={submit}>
      <h3 className="span-2">{task ? 'Edit task' : 'Add task'}</h3>
      <div className="field span-2">
        <label>Name<input ref={first} value={name} aria-invalid={Boolean(errors.fields.name)} aria-describedby={describedBy('task-name-error', errors.fields.name)} onChange={(event) => setName(event.target.value)} /></label>
        <FieldError id="task-name-error" message={errors.fields.name} />
      </div>
      <label className="span-2">Description<input value={description} onChange={(event) => setDescription(event.target.value)} /></label>
      <label>
        Milestone
        <select value={milestone} onChange={(event) => setMilestone(event.target.value)}>
          <option value="">Standalone task (Firm team)</option>
          {milestones.map((row) => <option key={row.id} value={row.id}>{row.name}</option>)}
        </select>
      </label>
      <p className="meta span-2">Tasks have no dates; only milestones have a target date.</p>
      <div className="form-actions span-2">
        <button type="submit">{task ? 'Save task' : 'Add task'}</button>
        <button type="button" className="secondary" onClick={onCancel}>Cancel</button>
      </div>
      {errors.message ? <p className="error form-error span-2" role="alert">{errors.message}</p> : null}
    </form>
  );
}

function ResponsibilityForm({ milestone, linked, onSaved }: { milestone: MilestoneRow; linked: LinkedVendor[]; onSaved: () => void }) {
  const [kind, setKind] = useState(milestone.responsible_kind);
  const [chosen, setChosen] = useState<string[]>(milestone.vendors.map((vendor) => vendor.id));
  const [message, setMessage] = useState('');
  // Linked vendors, plus any assigned vendor that has since been archived (FR-006).
  const options = [...linked.filter((vendor) => !vendor.archived), ...milestone.vendors.filter((vendor) => vendor.archived)];

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      await api(`/api/milestones/${milestone.id}/responsibility`, { method: 'PUT', body: JSON.stringify(kind === 'VENDORS' ? { kind, vendor_ids: chosen } : { kind }) });
      notify('Responsibility saved');
      setMessage('');
      onSaved();
    } catch (caught) {
      const { fields, message: text } = fieldErrors(caught);
      setMessage(fields.vendor_ids ?? text ?? 'Check the highlighted fields.');
    }
  }

  return (
    <form className="card grid" aria-label="Responsibility" onSubmit={submit}>
      <h3>Responsibility</h3>
      <fieldset className="form-section">
        <legend>Who is responsible</legend>
        {([['NONE', 'No responsible party'], ['FIRM_TEAM', 'Firm team'], ['VENDORS', 'Vendors linked to this project']] as const).map(([value, label]) => (
          <label key={value} className="choice"><input type="radio" name={`responsible-${milestone.id}`} checked={kind === value} onChange={() => setKind(value)} /> {label}</label>
        ))}
      </fieldset>
      {kind === 'VENDORS' ? (
        <fieldset className="form-section">
          <legend>Vendors</legend>
          {options.length === 0 ? <p className="muted">No vendor is linked to this project yet. Assign vendors on the Vendors tab first.</p> : null}
          {options.map((vendor) => (
            <label key={vendor.id} className="choice">
              <input type="checkbox" checked={chosen.includes(vendor.id)} onChange={(event) => setChosen(event.target.checked ? [...chosen, vendor.id] : chosen.filter((id) => id !== vendor.id))} />{' '}
              {vendor.name}{vendor.archived ? ' (archived)' : ''}
            </label>
          ))}
        </fieldset>
      ) : null}
      <div className="form-actions"><button type="submit">Save responsibility</button></div>
      {message ? <p className="error form-error" role="alert">{message}</p> : null}
    </form>
  );
}

// FR-054 to FR-060: delays and coordination issues are added, never edited or deleted.
function RecordForm({ projectId, target, linked, onSaved }: { projectId: string; target: { milestone_id?: string; task_id?: string }; linked: LinkedVendor[]; onSaved: () => void }) {
  const [kind, setKind] = useState<'delay' | 'issue'>('delay');
  const [text, setText] = useState('');
  const [vendors, setVendors] = useState<string[]>([]);
  const [error, setError] = useState('');
  useUnsavedGuard(text.trim() !== '');

  async function submit(event: FormEvent) {
    event.preventDefault();
    try {
      if (kind === 'delay') await api(`/api/projects/${projectId}/delays`, { method: 'POST', body: JSON.stringify({ reason: text, ...target }) });
      else await api(`/api/projects/${projectId}/coordination-issues`, { method: 'POST', body: JSON.stringify({ description: text, vendor_ids: vendors, ...target }) });
      notify(kind === 'delay' ? 'Delay recorded' : 'Coordination issue recorded');
      setText('');
      setVendors([]);
      setError('');
      onSaved();
    } catch (caught) {
      const { fields, message } = fieldErrors(caught);
      setError(fields.reason ?? fields.description ?? message);
    }
  }

  return (
    <form className="card grid record-form" aria-label="Record a delay or coordination issue" onSubmit={submit}>
      <div className="view-switch" role="radiogroup" aria-label="Record">
        {([['delay', 'Delay'], ['issue', 'Coordination issue']] as const).map(([value, label]) => (
          <label key={value} className={`view-option${kind === value ? ' is-selected' : ''}`}>
            <input type="radio" name={`record-kind-${target.milestone_id ?? target.task_id ?? 'project'}`} checked={kind === value} onChange={() => setKind(value)} />
            <span>{label}</span>
          </label>
        ))}
      </div>
      <label>{kind === 'delay' ? 'Reason' : 'Description'}<textarea rows={2} value={text} aria-invalid={Boolean(error)} onChange={(event) => setText(event.target.value)} /></label>
      {kind === 'issue' && linked.length > 0 ? (
        <fieldset className="form-section">
          <legend>Related vendors (optional)</legend>
          {linked.map((vendor) => (
            <label key={vendor.id} className="choice">
              <input type="checkbox" checked={vendors.includes(vendor.id)} onChange={(event) => setVendors(event.target.checked ? [...vendors, vendor.id] : vendors.filter((id) => id !== vendor.id))} /> {vendor.name}
            </label>
          ))}
        </fieldset>
      ) : null}
      <div className="form-actions"><button type="submit">{kind === 'delay' ? 'Record delay' : 'Record issue'}</button></div>
      {error ? <p className="error form-error" role="alert">{error}</p> : null}
      <p className="meta">Recorded entries are kept permanently; a correction is a new entry.</p>
    </form>
  );
}

function whereText(row: RecordTarget): string {
  if (row.task) return row.milestone ? `Task ${row.task.name}, milestone ${row.milestone.name}` : `Task ${row.task.name}`;
  if (row.milestone) return `Milestone ${row.milestone.name}`;
  return 'Project';
}

function Records({ delays, issues, empty }: { delays: DelayRow[]; issues: IssueRow[]; empty: string }) {
  const rows = [
    ...delays.map((row) => ({ ...row, kind: 'Delay', text: row.reason, vendors: [] as VendorRef[] })),
    ...issues.map((row) => ({ ...row, kind: 'Coordination issue', text: row.description })),
  ].sort((a, b) => b.created_at.localeCompare(a.created_at));
  if (rows.length === 0) return <p className="empty">{empty}</p>;
  return (
    <ul className="records record-rows" aria-label="Delays and coordination issues">
      {rows.map((row) => (
        <li key={`${row.kind}-${row.id}`}>
          <p><StatusPill status={row.kind === 'Delay' ? 'DELAYED' : 'NOT_STARTED'} label={row.kind} /> {row.text}</p>
          <p className="meta">
            {whereText(row)}
            {row.earlier_record ? ` · recorded on earlier record ${row.earlier_record.name}` : ''}
            {row.vendors.length > 0 ? ` · ${row.vendors.map((vendor) => `${vendor.name}${vendor.archived ? ' (archived)' : ''}`).join(', ')}` : ''}
            {` · ${row.created_by.name}, ${formatDateTime(row.created_at)}`}
          </p>
        </li>
      ))}
    </ul>
  );
}

// ---------- Earlier timeline records (SET-28, SET-29, SET-30) ----------

type LegacyItem = {
  id: string;
  item_type: 'MILESTONE' | 'ACTIVITY';
  name: string;
  deadline: string;
  responsible: { label: string };
  status: TaskStatus;
  last_update_on: string | null;
  latest_note: string | null;
  archived: boolean;
  converted_to: { kind: 'TASK' | 'MILESTONE'; task: Named | null; milestone: Named | null } | null;
};

export function EarlierRecords({ projectId, startOpen = false, highlightId }: { projectId: string; startOpen?: boolean; highlightId?: string }) {
  const [open, setOpen] = useState(startOpen);
  const [items, setItems] = useState<LegacyItem[] | null>(null);
  const [error, setError] = useState('');
  useEffect(() => {
    api<{ items: LegacyItem[]; archived_items: LegacyItem[] }>(`/api/projects/${projectId}/timeline`)
      .then((body) => setItems([...body.items, ...body.archived_items]))
      .catch((caught: Error) => setError(caught.message));
  }, [projectId]);
  useEffect(() => {
    if (open && highlightId && items) document.getElementById(`earlier-${highlightId}`)?.scrollIntoView({ block: 'center' });
  }, [open, highlightId, items]);
  if (error) return <p className="error" role="alert">{error}</p>;
  if (!items || items.length === 0) return null;
  const bodyId = `earlier-records-${projectId}`;
  return (
    <section className="card earlier-records" aria-labelledby="earlier-records-heading">
      <div className="earlier-head">
        <button type="button" id="earlier-records-heading" className="disclosure" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(!open)}>
          <span className="chevron" aria-hidden="true" />Earlier timeline records ({items.length})
        </button>
        <span className="read-only-tag"><span className="icon-lock" aria-hidden="true" />Read-only</span>
      </div>
      <p className="meta">The project timeline as it was before milestones and tasks. Kept for reference; it cannot be edited or deleted.</p>
      {open ? (
        <div id={bodyId} className="table-wrap">
          <table>
            <thead><tr><th scope="col">Record</th><th scope="col">Kind</th><th scope="col">Due date</th><th scope="col">Responsible</th><th scope="col">Latest update</th><th scope="col">Now on the board as</th></tr></thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id} id={`earlier-${item.id}`} className={item.id === highlightId ? 'is-highlighted' : undefined}>
                  <td data-label="Record">{item.name} {item.archived ? <ArchivedBadge /> : null}</td>
                  {/* VM-005-FR-039: earlier activities read as tasks; "deadline" reads as "Due date" (SET-29). */}
                  <td data-label="Kind">{item.item_type === 'MILESTONE' ? 'Milestone' : 'Task'}</td>
                  <td data-label="Due date">{formatDate(item.deadline)}</td>
                  <td data-label="Responsible">{item.responsible.label}</td>
                  <td data-label="Latest update">
                    {item.last_update_on ? `${taskStatusLabel(item.status)} · ${formatDate(item.last_update_on)}${item.latest_note ? ` · “${item.latest_note}”` : ''}` : <span className="muted">No update recorded</span>}
                  </td>
                  <td data-label="Now on the board as">
                    {item.converted_to?.milestone ? <a href={boardHref(projectId, { milestone: item.converted_to.milestone.id })}>{item.converted_to.milestone.name}</a> : null}
                    {item.converted_to?.task ? <>{item.converted_to.milestone ? ' › ' : ''}<a href={boardHref(projectId, { task: item.converted_to.task.id })}>{item.converted_to.task.name}</a></> : null}
                    {!item.converted_to ? <span className="muted">{item.archived ? 'Not converted (archived)' : 'Not converted'}</span> : null}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </section>
  );
}

// ---------- List and timeline (FR-032, T019) ----------

const monthFormat = new Intl.DateTimeFormat('en-IN', { month: 'long', year: 'numeric', timeZone: 'UTC' });

function MilestoneTableRows({ projectId, milestones }: { projectId: string; milestones: MilestoneRow[] }) {
  return (
    <>
      {milestones.map((row) => (
        <tr key={row.id}>
          <td data-label="Milestone"><a href={boardHref(projectId, { view: 'list', milestone: row.id })}>{row.name}</a> {row.archived ? <ArchivedBadge /> : null}</td>
          <td data-label="Target date">{row.target_date ? formatDate(row.target_date) : <span className="muted">Not set</span>}</td>
          <td data-label="Status">
            <span className="pill-row">
              <StatusPill status={row.status} label={milestoneStatusLabel(row.status)} />
              {row.overdue_days !== null ? <StatusPill status="OVERDUE" label={overdueLabel(row.overdue_days)} /> : null}
            </span>
          </td>
          <td data-label="Progress">
            {row.archived ? <span className="muted">Not counted (archived)</span> : row.progress.total === 0 ? <span className="muted">No tasks yet</span> : (
              <span className="progress-meter">
                <span>{row.status === 'COMPLETED' ? '✓ ' : ''}{row.progress.done} of {row.progress.total} tasks done</span>
                <span className={`progress-bar${row.progress.percent === 100 ? ' is-complete' : ''}`} aria-hidden="true"><span style={{ width: `${row.progress.percent}%` }} /></span>
              </span>
            )}
          </td>
          <td data-label="Responsible">{responsibleText(row.responsible_kind, row.vendors)}</td>
        </tr>
      ))}
    </>
  );
}

export function ListTimeline({ projectId, milestones, archived }: { projectId: string; milestones: MilestoneRow[]; archived: MilestoneRow[] }) {
  const [showArchived, setShowArchived] = useState(false);
  // Dated milestones by target date, undated after (FR-032); the server already orders them so.
  const groups: { label: string; rows: MilestoneRow[] }[] = [];
  for (const row of milestones) {
    const label = row.target_date ? monthFormat.format(new Date(`${row.target_date}T00:00:00Z`)) : 'No target date';
    const last = groups.at(-1);
    if (last && last.label === label) last.rows.push(row);
    else groups.push({ label, rows: [row] });
  }
  const head = <thead><tr><th scope="col">Milestone</th><th scope="col">Target date</th><th scope="col">Status</th><th scope="col">Progress</th><th scope="col">Responsible</th></tr></thead>;
  return (
    <div className="list-timeline">
      {milestones.length === 0 ? <p className="empty">No milestones yet. Add a milestone to plan the project.</p> : (
        <div className="table-wrap">
          <table aria-label="Milestones by target date">
            {head}
            {groups.map((group) => (
              <tbody key={group.label} className="month-group">
                <tr className="month-row"><th colSpan={5} scope="rowgroup">{group.label}</th></tr>
                <MilestoneTableRows projectId={projectId} milestones={group.rows} />
              </tbody>
            ))}
          </table>
        </div>
      )}
      {archived.length > 0 ? (
        <div className="archived-milestones">
          <button type="button" className="disclosure small" aria-expanded={showArchived} aria-controls="archived-milestones" onClick={() => setShowArchived(!showArchived)}>
            <span className="chevron" aria-hidden="true" />Archived milestones ({archived.length})
          </button>
          {showArchived ? (
            <div id="archived-milestones" className="table-wrap">
              <table aria-label="Archived milestones">{head}<tbody><MilestoneTableRows projectId={projectId} milestones={archived} /></tbody></table>
              <p className="meta">Archived milestones stay readable. Restore one to change it.</p>
            </div>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

// ---------- Milestone and task panels ----------

type StatusChange = { id: string; old_status: string | null; new_status: string; created_at: string; created_by: Person; automatic?: boolean; trigger_task?: Named | null; source?: string };

function StatusHistory({ url, kind }: { url: string; kind: 'milestone' | 'task' }) {
  const [rows, setRows] = useState<StatusChange[] | null>(null);
  useEffect(() => {
    api<{ status_changes: StatusChange[] }>(url).then((body) => setRows(body.status_changes)).catch(() => setRows([]));
  }, [url]);
  if (!rows) return null;
  const label = (status: string | null) => (status ? (kind === 'milestone' ? milestoneStatusLabel(status as never) : taskStatusLabel(status as TaskStatus)) : '');
  return (
    <section className="grid" aria-label="Status history">
      <h4>Status history</h4>
      {rows.length === 0 ? <p className="empty">No status changes yet.</p> : (
        <ul className="records record-rows">
          {[...rows].reverse().map((row) => (
            <li key={row.id}>
              <p>
                {row.source === 'MIGRATED' ? `Started as ${label(row.new_status)} (migrated from the earlier timeline)` : `${label(row.old_status)} → ${label(row.new_status)}`}
                {row.automatic ? <span className="meta"> · automatic{row.trigger_task ? `, after a change to ${row.trigger_task.name}` : ''}</span> : null}
              </p>
              <p className="meta">{row.created_by.name}, {formatDateTime(row.created_at)}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

function MilestonePanel({ projectId, milestone, board, linked, readOnly, onChanged }: { projectId: string; milestone: MilestoneRow; board: BoardData; linked: LinkedVendor[]; readOnly: boolean; onChanged: () => void }) {
  const [editing, setEditing] = useState(false);
  const [confirmArchive, setConfirmArchive] = useState(false);
  const [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), [milestone.id]);
  const archivedTasks = board.archived_tasks.filter((task) => task.milestone_id === milestone.id);
  const delays = board.delays.filter((row) => row.milestone?.id === milestone.id);
  const issues = board.coordination_issues.filter((row) => row.milestone?.id === milestone.id);
  const locked = readOnly || milestone.archived;

  async function setArchived(archived: boolean) {
    try {
      await api(`/api/milestones/${milestone.id}/${archived ? 'archive' : 'restore'}`, { method: 'POST' });
      notify(archived ? 'Milestone archived' : 'Milestone restored');
      onChanged();
    } catch (caught) {
      setError(fieldErrors(caught).message);
    }
  }

  async function restoreTask(id: string) {
    try {
      await api(`/api/tasks/${id}/restore`, { method: 'POST' });
      notify('Task restored');
      onChanged();
    } catch (caught) {
      setError(fieldErrors(caught).message);
    }
  }

  return (
    <section className="card detail-panel" aria-labelledby="milestone-panel-heading">
      <div className="card-heading">
        <h3 id="milestone-panel-heading" ref={heading} tabIndex={-1}>Milestone: {milestone.name}</h3>
        {milestone.archived ? <ArchivedBadge /> : null}
        <a className="close-link" href={boardHref(projectId)}>Close</a>
      </div>
      <dl className="kv-list">
        <div className="fact"><dt>Status</dt><dd><span className="pill-row"><StatusPill status={milestone.status} label={milestoneStatusLabel(milestone.status)} />{milestone.overdue_days !== null ? <StatusPill status="OVERDUE" label={overdueLabel(milestone.overdue_days)} /> : null}</span></dd></div>
        <div className="fact"><dt>Target date</dt><dd>{milestone.target_date ? formatDate(milestone.target_date) : 'Not set'}</dd></div>
        <div className="fact"><dt>Progress</dt><dd>{milestone.progress.done} of {milestone.progress.total} tasks done ({milestone.progress.percent}%)</dd></div>
        <div className="fact"><dt>Responsible</dt><dd>{responsibleText(milestone.responsible_kind, milestone.vendors)}</dd></div>
        {milestone.description ? <div className="fact"><dt>Description</dt><dd>{milestone.description}</dd></div> : null}
      </dl>
      <p className="meta">Status and progress follow the milestone's tasks; they cannot be set by hand.</p>
      {!readOnly ? (
        <div className="form-actions">
          {!milestone.archived ? <button type="button" className="secondary" onClick={() => setEditing(!editing)} aria-expanded={editing}>Edit milestone</button> : null}
          <button type="button" className={milestone.archived ? 'secondary' : 'danger'} onClick={() => (milestone.archived ? setArchived(false) : setConfirmArchive(true))}>
            {milestone.archived ? 'Restore milestone' : 'Archive milestone'}
          </button>
        </div>
      ) : null}
      <ConfirmDialog
        open={confirmArchive}
        title={`Archive ${milestone.name}?`}
        message="It leaves the board and stops counting towards project progress. Nothing is deleted: its tasks, history, delays and issues stay, and it can be restored at any time."
        confirmLabel="Archive milestone"
        danger
        onCancel={() => setConfirmArchive(false)}
        onConfirm={() => {
          setConfirmArchive(false);
          setArchived(true);
        }}
      />
      {editing && !locked ? <MilestoneForm projectId={projectId} milestone={milestone} onSaved={() => { setEditing(false); onChanged(); }} onCancel={() => setEditing(false)} /> : null}
      {!locked ? <ResponsibilityForm key={`${milestone.id}-${milestone.responsible_kind}-${milestone.vendors.length}`} milestone={milestone} linked={linked} onSaved={onChanged} /> : null}
      <section className="grid" aria-label="Tasks">
        <h4>Tasks</h4>
        {milestone.tasks.length === 0 ? <p className="empty">No tasks yet.</p> : (
          <ul className="records record-rows">
            {milestone.tasks.map((task) => (
              <li key={task.id}><a href={boardHref(projectId, { task: task.id })}>{task.name}</a> <StatusPill status={task.status} label={taskStatusLabel(task.status)} /></li>
            ))}
          </ul>
        )}
        {archivedTasks.length > 0 ? (
          <>
            <p className="meta">Archived tasks (not counted in progress)</p>
            <ul className="records record-rows">
              {archivedTasks.map((task) => (
                <li key={task.id}>
                  <a href={boardHref(projectId, { task: task.id })}>{task.name}</a> <ArchivedBadge />
                  {!locked ? <button type="button" className="secondary small" onClick={() => restoreTask(task.id)}>Restore {task.name}</button> : null}
                </li>
              ))}
            </ul>
          </>
        ) : null}
      </section>
      <StatusHistory url={`/api/milestones/${milestone.id}/history`} kind="milestone" />
      <section className="grid" aria-label="Milestone delays and coordination issues">
        <h4>Delays and coordination issues</h4>
        <Records delays={delays} issues={issues} empty="None recorded for this milestone." />
        {!locked ? <RecordForm projectId={projectId} target={{ milestone_id: milestone.id }} linked={linked} onSaved={onChanged} /> : null}
      </section>
      {error ? <p className="error form-error" role="alert">{error}</p> : null}
    </section>
  );
}

function TaskPanel({ projectId, task, board, linked, readOnly, onChanged }: { projectId: string; task: TaskRow; board: BoardData; linked: LinkedVendor[]; readOnly: boolean; onChanged: () => void }) {
  const [editing, setEditing] = useState(false);
  const [error, setError] = useState('');
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), [task.id]);
  const milestone = [...board.milestones, ...board.archived_milestones].find((row) => row.id === task.milestone_id) ?? null;
  const locked = readOnly || Boolean(milestone?.archived);
  const delays = board.delays.filter((row) => row.task?.id === task.id);
  const issues = board.coordination_issues.filter((row) => row.task?.id === task.id);

  async function setArchived(archived: boolean) {
    try {
      await api(`/api/tasks/${task.id}/${archived ? 'archive' : 'restore'}`, { method: 'POST' });
      notify(archived ? 'Task archived' : 'Task restored');
      onChanged();
    } catch (caught) {
      setError(fieldErrors(caught).message);
    }
  }

  return (
    <section className="card detail-panel" aria-labelledby="task-panel-heading">
      <div className="card-heading">
        <h3 id="task-panel-heading" ref={heading} tabIndex={-1}>Task: {task.name}</h3>
        {task.archived ? <ArchivedBadge /> : null}
        <a className="close-link" href={boardHref(projectId)}>Close</a>
      </div>
      <dl className="kv-list">
        <div className="fact"><dt>Status</dt><dd><StatusPill status={task.status} label={taskStatusLabel(task.status)} /></dd></div>
        <div className="fact"><dt>Milestone</dt><dd>{milestone ? <a href={boardHref(projectId, { milestone: milestone.id })}>{milestone.name}</a> : 'Standalone task'}</dd></div>
        <div className="fact"><dt>Responsible</dt><dd>{responsibleText(task.responsible.kind, task.responsible.vendors)}</dd></div>
        {task.description ? <div className="fact"><dt>Description</dt><dd>{task.description}</dd></div> : null}
      </dl>
      {!locked ? (
        <div className="form-actions">
          {!task.archived ? <button type="button" className="secondary" aria-expanded={editing} onClick={() => setEditing(!editing)}>Edit task</button> : null}
          <button type="button" className="secondary" onClick={() => setArchived(!task.archived)}>{task.archived ? 'Restore task' : 'Archive task'}</button>
        </div>
      ) : null}
      {editing && !locked && !task.archived ? <TaskForm projectId={projectId} milestones={board.milestones} task={task} onSaved={() => { setEditing(false); onChanged(); }} onCancel={() => setEditing(false)} /> : null}
      <StatusHistory url={`/api/tasks/${task.id}/history`} kind="task" />
      <section className="grid" aria-label="Task delays and coordination issues">
        <h4>Delays and coordination issues</h4>
        <Records delays={delays} issues={issues} empty="None recorded for this task." />
        {!locked && !task.archived ? <RecordForm projectId={projectId} target={{ task_id: task.id }} linked={linked} onSaved={onChanged} /> : null}
      </section>
      {error ? <p className="error form-error" role="alert">{error}</p> : null}
    </section>
  );
}

// FR-011 (T039): archived standalone tasks stay readable and can be restored. Archived tasks of a milestone are listed
// in that milestone's panel.
function ArchivedStandalone({ projectId, tasks, readOnly, onChanged }: { projectId: string; tasks: TaskRow[]; readOnly: boolean; onChanged: () => void }) {
  const [open, setOpen] = useState(false);
  const [error, setError] = useState('');
  if (tasks.length === 0) return null;
  async function restore(id: string) {
    try {
      await api(`/api/tasks/${id}/restore`, { method: 'POST' });
      notify('Task restored');
      onChanged();
    } catch (caught) {
      setError(fieldErrors(caught).message);
    }
  }
  return (
    <section className="card archived-standalone" aria-labelledby="archived-standalone-heading">
      <button type="button" id="archived-standalone-heading" className="disclosure small" aria-expanded={open} aria-controls="archived-standalone-list" onClick={() => setOpen(!open)}>
        <span className="chevron" aria-hidden="true" />Archived standalone tasks ({tasks.length})
      </button>
      {open ? (
        <ul id="archived-standalone-list" className="records record-rows">
          {tasks.map((task) => (
            <li key={task.id}>
              <a href={boardHref(projectId, { task: task.id })}>{task.name}</a> <ArchivedBadge /> <StatusPill status={task.status} label={taskStatusLabel(task.status)} />
              {!readOnly ? <button type="button" className="secondary small" onClick={() => restore(task.id)}>Restore {task.name}</button> : null}
            </li>
          ))}
        </ul>
      ) : null}
      <p className="meta">Archived tasks are kept and not counted in progress.</p>
      {error ? <p className="error form-error" role="alert">{error}</p> : null}
    </section>
  );
}

// ---------- The tab ----------

export function ProjectBoard({
  projectId,
  board,
  linked,
  view,
  milestoneId,
  taskId,
  earlierOpen,
  highlightItemId,
  onChanged,
}: {
  projectId: string;
  board: BoardData;
  linked: LinkedVendor[];
  view: BoardView;
  milestoneId?: string;
  taskId?: string;
  earlierOpen?: boolean;
  highlightItemId?: string;
  onChanged: () => void;
}) {
  const [adding, setAdding] = useState<'milestone' | 'task' | null>(null);
  const readOnly = board.project.archived;
  const allMilestones = [...board.milestones, ...board.archived_milestones];
  const allTasks: TaskRow[] = [...board.milestones.flatMap((row) => row.tasks), ...board.archived_milestones.flatMap((row) => row.tasks), ...board.standalone_tasks, ...board.archived_tasks];
  const selectedMilestone = milestoneId ? allMilestones.find((row) => row.id === milestoneId) : undefined;
  const selectedTask = taskId ? allTasks.find((row) => row.id === taskId) : undefined;

  // VM-002-FR-016, FR-022; VM-005-FR-028: a move saves at once; moving to Done names the task with project progress.
  async function move(task: BoardTask, status: TaskStatus): Promise<boolean> {
    try {
      const result = await api<{ project_progress: { done: number; total: number } }>(`/api/tasks/${task.id}/status`, { method: 'POST', body: JSON.stringify({ status }) });
      notify(status === 'DONE' ? taskDoneMessage(task.name, result.project_progress) : `${task.name} moved to ${taskStatusLabel(status)}.`);
      onChanged();
      return true;
    } catch {
      return false;
    }
  }

  function setView(next: BoardView) {
    window.location.hash = boardHref(projectId, { view: next });
  }

  return (
    <div className="project-board">
      <section className="card board-card" aria-labelledby="board-heading">
        <div className="board-toolbar">
          <h2 id="board-heading">Milestones and tasks</h2>
          <div className="view-switch" role="radiogroup" aria-label="View">
            {([['board', 'Board'], ['list', 'List and timeline']] as const).map(([value, label]) => (
              <label key={value} className={`view-option${view === value ? ' is-selected' : ''}`}>
                <input type="radio" name="board-view" value={value} checked={view === value} onChange={() => setView(value)} />
                <span>{label}</span>
              </label>
            ))}
          </div>
          {!readOnly ? (
            <div className="board-actions">
              <button type="button" className="secondary" aria-expanded={adding === 'milestone'} onClick={() => setAdding(adding === 'milestone' ? null : 'milestone')}>Add milestone</button>
              <button type="button" aria-expanded={adding === 'task'} onClick={() => setAdding(adding === 'task' ? null : 'task')}>Add task</button>
            </div>
          ) : null}
        </div>
        {readOnly ? <p className="notice archived-note">This project is archived. Its milestones and tasks are kept and read-only until it is restored.</p> : null}
        {adding === 'milestone' ? <MilestoneForm projectId={projectId} onSaved={() => { setAdding(null); onChanged(); }} onCancel={() => setAdding(null)} /> : null}
        {adding === 'task' ? <TaskForm projectId={projectId} milestones={board.milestones} onSaved={() => { setAdding(null); onChanged(); }} onCancel={() => setAdding(null)} /> : null}
        {view === 'board' ? (
          board.milestones.length === 0 && board.standalone_tasks.length === 0 ? (
            <p className="empty">No milestones or tasks yet. Add a milestone to plan the project, or a standalone task for the Firm team.</p>
          ) : (
            <BoardColumns milestones={board.milestones} hrefFor={(id) => boardHref(projectId, { milestone: id })} openId={milestoneId} onMove={readOnly ? async () => false : move} />
          )
        ) : (
          <ListTimeline projectId={projectId} milestones={board.milestones} archived={board.archived_milestones} />
        )}
      </section>
      {view === 'board' && board.standalone_tasks.length > 0 ? <StandaloneCard tasks={board.standalone_tasks} onMove={readOnly ? async () => false : move} /> : null}
      <ArchivedStandalone projectId={projectId} tasks={board.archived_tasks.filter((task) => task.milestone_id === null)} readOnly={readOnly} onChanged={onChanged} />
      {selectedMilestone ? <MilestonePanel key={selectedMilestone.id} projectId={projectId} milestone={selectedMilestone} board={board} linked={linked} readOnly={readOnly} onChanged={onChanged} /> : null}
      {selectedTask ? <TaskPanel key={selectedTask.id} projectId={projectId} task={selectedTask} board={board} linked={linked} readOnly={readOnly} onChanged={onChanged} /> : null}
      <EarlierRecords projectId={projectId} startOpen={earlierOpen} highlightId={highlightItemId} />
      <section className="card grid" aria-labelledby="project-records-heading">
        <h3 id="project-records-heading">Delays and coordination issues</h3>
        <Records delays={board.delays} issues={board.coordination_issues} empty="No delays or coordination issues recorded." />
        {!readOnly ? <RecordForm projectId={projectId} target={{}} linked={linked.filter((vendor) => !vendor.archived)} onSaved={onChanged} /> : null}
      </section>
    </div>
  );
}

