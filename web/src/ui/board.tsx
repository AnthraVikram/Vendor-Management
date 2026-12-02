import { DragEvent, KeyboardEvent, useRef, useState } from 'react';
import { StatusPill } from '../badges';
import { formatDate } from '../time';

// VM-002 board pieces (SET-29, SET-30; supersedes the VM-005 T010 section layout for this board). The three columns hold
// milestone cards by derived status; a card's column is never chosen by staff (VM-002-FR-025, VM-005-FR-035), so cards
// are not draggable. Tasks expand inside the card, grouped Not Started, In Progress and Done, and move between the
// groups by drag-and-drop or the Move menu (VM-002-FR-022, FR-023). Tasks show no date or overdue flag (FR-036).

export type TaskStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'DONE';
export type MilestoneStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'COMPLETED';
export type BoardTask = { id: string; name: string; status: TaskStatus };
export type VendorRef = { id: string; name: string; archived: boolean };
export type BoardMilestone = {
  id: string;
  name: string;
  status: MilestoneStatus;
  target_date: string | null;
  overdue_days: number | null;
  responsible_kind: 'NONE' | 'FIRM_TEAM' | 'VENDORS';
  vendors: VendorRef[];
  progress: { done: number; total: number; percent: number };
  tasks: BoardTask[];
};
// Resolves false when the save failed; the task then stays where it was (VM-005-FR-034).
export type MoveTask = (task: BoardTask, status: TaskStatus) => Promise<boolean>;

export const TASK_STATUSES: { status: TaskStatus; label: string }[] = [
  { status: 'NOT_STARTED', label: 'Not Started' },
  { status: 'IN_PROGRESS', label: 'In Progress' },
  { status: 'DONE', label: 'Done' },
];
export const MILESTONE_STATUSES: { status: MilestoneStatus; label: string }[] = [
  { status: 'NOT_STARTED', label: 'Not Started' },
  { status: 'IN_PROGRESS', label: 'In Progress' },
  { status: 'COMPLETED', label: 'Completed' },
];
export const taskStatusLabel = (status: TaskStatus) => TASK_STATUSES.find((row) => row.status === status)!.label;
export const milestoneStatusLabel = (status: MilestoneStatus) => MILESTONE_STATUSES.find((row) => row.status === status)!.label;

// FR-015: tasks show their milestone's responsibility; standalone tasks are the Firm team's.
export function responsibleText(kind: BoardMilestone['responsible_kind'], vendors: VendorRef[]): string {
  if (kind === 'FIRM_TEAM') return 'Firm team';
  // FR-006: a vendor archived after assignment stays, marked by name.
  if (kind === 'VENDORS' && vendors.length > 0) return vendors.map((vendor) => (vendor.archived ? `${vendor.name} (archived)` : vendor.name)).join(', ');
  return 'Not assigned';
}

export function overdueLabel(days: number): string {
  return `${days} ${days === 1 ? 'day' : 'days'} overdue`;
}

function TaskRow({ task, onMove }: { task: BoardTask; onMove: (status: TaskStatus) => void }) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const menuId = `move-${task.id}`;

  function closeOnEscape(event: KeyboardEvent) {
    if (event.key !== 'Escape' || !open) return;
    event.stopPropagation();
    setOpen(false);
    button.current?.focus();
  }

  return (
    <li
      className={`task-card${task.status === 'DONE' ? ' is-done' : ''}`}
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData('text/plain', task.id);
        event.dataTransfer.effectAllowed = 'move';
      }}
      onKeyDown={closeOnEscape}
    >
      <span className="grip" aria-hidden="true" />
      {task.status === 'DONE' ? <span className="done-mark" aria-hidden="true">✓</span> : null}
      <span className="task-name">{task.name}</span>
      <div className="task-actions">
        <button
          type="button"
          ref={button}
          className="secondary small"
          aria-haspopup="menu"
          aria-expanded={open}
          aria-controls={open ? menuId : undefined}
          aria-label={`Move ${task.name}`}
          onClick={() => setOpen(!open)}
        >
          Move
        </button>
        {open ? (
          <ul id={menuId} className="task-menu" role="menu" aria-label={`Move ${task.name}`}>
            {TASK_STATUSES.filter((column) => column.status !== task.status).map((column) => (
              <li key={column.status} role="none">
                <button
                  type="button"
                  role="menuitem"
                  className="secondary small"
                  onClick={() => {
                    setOpen(false);
                    button.current?.focus();
                    onMove(column.status);
                  }}
                >
                  {column.label}
                </button>
              </li>
            ))}
          </ul>
        ) : null}
      </div>
    </li>
  );
}

// The three status groups of one card or of the standalone tasks. `owner` names them for assistive technology, since
// several cards are open at once. A failed save leaves the task in its group with a plain message.
export function TaskGroups({ owner, tasks, onMove, lanes = false }: { owner: string; tasks: BoardTask[]; onMove: MoveTask; lanes?: boolean }) {
  const [message, setMessage] = useState('');

  async function move(task: BoardTask, status: TaskStatus) {
    if (status === task.status) return;
    setMessage('');
    if (!(await onMove(task, status))) setMessage(`${task.name} could not be moved. It stays in ${taskStatusLabel(task.status)}.`);
  }

  function drop(event: DragEvent, status: TaskStatus) {
    event.preventDefault();
    const task = tasks.find((candidate) => candidate.id === event.dataTransfer.getData('text/plain'));
    if (task) move(task, status);
  }

  return (
    <>
      <div className={lanes ? 'task-lanes' : 'task-groups'}>
        {TASK_STATUSES.map((group) => {
          const inGroup = tasks.filter((task) => task.status === group.status);
          if (!lanes && inGroup.length === 0) {
            // An empty group still takes a dropped task.
            return (
              <section key={group.status} className="task-group is-empty" aria-label={`${owner}: ${group.label}`} onDragOver={(event) => event.preventDefault()} onDrop={(event) => drop(event, group.status)}>
                <p className="task-group-head">{group.label} (0)</p>
              </section>
            );
          }
          return (
            <section key={group.status} className="task-group" aria-label={`${owner}: ${group.label}`} onDragOver={(event) => event.preventDefault()} onDrop={(event) => drop(event, group.status)}>
              <p className="task-group-head">{group.label} ({inGroup.length})</p>
              {inGroup.length > 0 ? (
                <ul className="task-list">
                  {inGroup.map((task) => <TaskRow key={task.id} task={task} onMove={(status) => move(task, status)} />)}
                </ul>
              ) : <p className="muted task-group-empty">No tasks</p>}
            </section>
          );
        })}
      </div>
      {message ? <p className="error" role="alert">{message}</p> : null}
    </>
  );
}

export function MilestoneCard({ milestone, href, startOpen = false, onMove }: { milestone: BoardMilestone; href: string; startOpen?: boolean; onMove: MoveTask }) {
  const [open, setOpen] = useState(startOpen);
  const bodyId = `milestone-tasks-${milestone.id}`;
  const { done, total, percent } = milestone.progress;
  return (
    <article className="milestone-card" aria-labelledby={`milestone-name-${milestone.id}`}>
      <h4 id={`milestone-name-${milestone.id}`}><a href={href}>{milestone.name}</a></h4>
      <p className="milestone-line">
        <span className="icon-calendar" aria-hidden="true" />
        {milestone.target_date ? <span>Target {formatDate(milestone.target_date)}</span> : <span className="muted">No target date</span>}
        {milestone.overdue_days !== null ? <StatusPill status="OVERDUE" label={overdueLabel(milestone.overdue_days)} /> : null}
      </p>
      <p className="milestone-progress">
        <span className={`progress-bar${percent === 100 ? ' is-complete' : ''}`} aria-hidden="true"><span style={{ width: `${percent}%` }} /></span>
        <strong>{percent}%</strong>
      </p>
      {total > 0 ? (
        <>
          <p className="milestone-count">{done} of {total} tasks done</p>
          <button type="button" className="link-button tasks-toggle" aria-expanded={open} aria-controls={bodyId} onClick={() => setOpen(!open)}>
            {total} {total === 1 ? 'task' : 'tasks'}<span className="chevron" aria-hidden="true" />
          </button>
          {open ? <div id={bodyId}><TaskGroups owner={milestone.name} tasks={milestone.tasks} onMove={onMove} /></div> : null}
        </>
      ) : <p className="milestone-count muted">No tasks yet</p>}
      <p className="milestone-line milestone-vendors">
        <span className="icon-people" aria-hidden="true" />
        <span className={milestone.responsible_kind === 'NONE' || (milestone.responsible_kind === 'VENDORS' && milestone.vendors.length === 0) ? 'muted' : undefined}>
          {responsibleText(milestone.responsible_kind, milestone.vendors)}
        </span>
      </p>
    </article>
  );
}

// The board: three columns by derived milestone status. On phones the columns stay side by side and scroll sideways,
// with a chip per column to jump to it (SET-29, SET-30).
export function BoardColumns({ milestones, hrefFor, openId, onMove }: { milestones: BoardMilestone[]; hrefFor: (id: string) => string; openId?: string; onMove: MoveTask }) {
  const scroller = useRef<HTMLDivElement>(null);
  return (
    <>
      <div className="board-jump" aria-label="Go to column">
        {MILESTONE_STATUSES.map((column, index) => (
          <button
            key={column.status}
            type="button"
            className="filter-chip"
            onClick={() => scroller.current?.children[index]?.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'start' })}
          >
            {column.label} {milestones.filter((milestone) => milestone.status === column.status).length}
          </button>
        ))}
      </div>
      <div className="board-columns" ref={scroller}>
        {MILESTONE_STATUSES.map((column) => {
          const inColumn = milestones.filter((milestone) => milestone.status === column.status);
          return (
            <section key={column.status} className={`board-column column-${column.status.toLowerCase().replace('_', '-')}`} aria-labelledby={`column-${column.status}`}>
              <h3 className="board-column-head" id={`column-${column.status}`}>
                <span className="column-icon" aria-hidden="true" />
                {column.label} <span className="count-badge">{inColumn.length}</span>
              </h3>
              {inColumn.map((milestone) => (
                <MilestoneCard key={milestone.id} milestone={milestone} href={hrefFor(milestone.id)} startOpen={milestone.id === openId} onMove={onMove} />
              ))}
            </section>
          );
        })}
      </div>
    </>
  );
}

export function StandaloneCard({ tasks, onMove }: { tasks: BoardTask[]; onMove: MoveTask }) {
  const done = tasks.filter((task) => task.status === 'DONE').length;
  return (
    <section className="card standalone-card" aria-labelledby="standalone-tasks-heading">
      <div className="standalone-head">
        <span className="icon-standalone" aria-hidden="true" />
        <h3 id="standalone-tasks-heading">Standalone tasks</h3>
        <StatusPill status="NOT_STARTED" label="Not in a milestone" />
        <span className="meta">Firm team · {done} of {tasks.length} tasks done</span>
      </div>
      <TaskGroups owner="Standalone tasks" tasks={tasks} onMove={onMove} lanes />
    </section>
  );
}
