import { DragEvent, KeyboardEvent, useRef, useState } from 'react';
import { StatusPill } from '../badges';
import { formatDate } from '../time';
import { ProgressCue } from './progress-cue';

// VM-005 T010 (FR-033 to FR-037): the shared Kanban pieces. VM-002 builds the board tab with them (SET-17) and owns
// the data, the statuses and the save. These only present: no dates or overdue flags on tasks, and nothing that marks a
// milestone Done or sets progress (FR-035, FR-036).

export type TaskStatus = 'NOT_STARTED' | 'IN_PROGRESS' | 'DONE';
export type BoardTask = { id: string; name: string; status: TaskStatus };
export type BoardMilestone = {
  id: string;
  name: string;
  status: string;
  status_label: string;
  target_date: string;
  overdue_days: number | null;
  vendors: string[];
  progress: { done: number; total: number };
};
// Resolves false when the save failed; the card then stays where it was (FR-034).
export type MoveTask = (taskId: string, status: TaskStatus) => Promise<boolean>;

const COLUMNS: { status: TaskStatus; label: string }[] = [
  { status: 'NOT_STARTED', label: 'Not Started' },
  { status: 'IN_PROGRESS', label: 'In Progress' },
  { status: 'DONE', label: 'Done' },
];
const labelOf = (status: TaskStatus) => COLUMNS.find((column) => column.status === status)!.label;

function TaskCard({ task, responsible, onMove }: { task: BoardTask; responsible: string; onMove: (status: TaskStatus) => void }) {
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
      className="task-card"
      draggable
      onDragStart={(event) => {
        event.dataTransfer.setData('text/plain', task.id);
        event.dataTransfer.effectAllowed = 'move';
      }}
      onKeyDown={closeOnEscape}
    >
      <p className="task-name">{task.name}</p>
      <p className="meta">{responsible}</p>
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
            {COLUMNS.filter((column) => column.status !== task.status).map((column) => (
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

// Three status columns; on phones CSS stacks them one below another, each with its count (FR-037).
function Columns({ tasks, responsible, onMove }: { tasks: BoardTask[]; responsible: string; onMove: MoveTask }) {
  const [message, setMessage] = useState('');

  async function move(task: BoardTask, status: TaskStatus) {
    if (status === task.status) return;
    setMessage('');
    if (!(await onMove(task.id, status))) setMessage(`${task.name} could not be moved. It stays in ${labelOf(task.status)}.`);
  }

  function drop(event: DragEvent, status: TaskStatus) {
    event.preventDefault();
    const task = tasks.find((candidate) => candidate.id === event.dataTransfer.getData('text/plain'));
    if (task) move(task, status);
  }

  return (
    <>
      <div className="board-columns">
        {COLUMNS.map((column) => {
          const inColumn = tasks.filter((task) => task.status === column.status);
          return (
            <section key={column.status} className="board-column" aria-label={column.label} onDragOver={(event) => event.preventDefault()} onDrop={(event) => drop(event, column.status)}>
              <h4 className="board-column-head">{column.label} <span className="count-badge">{inColumn.length}</span></h4>
              <ul className="task-list">
                {inColumn.map((task) => <TaskCard key={task.id} task={task} responsible={responsible} onMove={(status) => move(task, status)} />)}
              </ul>
            </section>
          );
        })}
      </div>
      {message ? <p className="error" role="alert">{message}</p> : null}
    </>
  );
}

export function MilestoneSection({ milestone, tasks, defaultCollapsed = false, onMove }: { milestone: BoardMilestone; tasks: BoardTask[]; defaultCollapsed?: boolean; onMove: MoveTask }) {
  const [expanded, setExpanded] = useState(!defaultCollapsed);
  const bodyId = `milestone-${milestone.id}`;
  const days = milestone.overdue_days;
  return (
    <section className="card milestone-section" aria-labelledby={`${bodyId}-name`}>
      <div className="milestone-head">
        <button type="button" className="milestone-toggle link-button" aria-expanded={expanded} aria-controls={bodyId} onClick={() => setExpanded(!expanded)}>
          <span className="chevron" aria-hidden="true" />
          <span id={`${bodyId}-name`}>{milestone.name}</span>
        </button>
        <StatusPill status={milestone.status} label={milestone.status_label} />
        <span className="meta">Target {formatDate(milestone.target_date)}</span>
        {days !== null && days > 0 ? <StatusPill status="OVERDUE" label={`${days} ${days === 1 ? 'day' : 'days'} overdue`} /> : null}
        <span className="meta">{milestone.vendors.join(', ')}</span>
        <ProgressCue done={milestone.progress.done} total={milestone.progress.total} />
        <span className="meta">{tasks.length} {tasks.length === 1 ? 'task' : 'tasks'}</span>
      </div>
      {expanded ? (
        <div id={bodyId}>
          <Columns tasks={tasks} responsible={milestone.vendors.join(', ')} onMove={onMove} />
        </div>
      ) : null}
    </section>
  );
}

export function StandaloneSection({ tasks, onMove }: { tasks: BoardTask[]; onMove: MoveTask }) {
  return (
    <section className="card milestone-section" aria-labelledby="standalone-tasks-heading">
      <h3 id="standalone-tasks-heading">Standalone Tasks</h3>
      <Columns tasks={tasks} responsible="Firm team" onMove={onMove} />
    </section>
  );
}
