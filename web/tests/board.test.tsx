import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { BoardColumns, MilestoneCard, StandaloneCard, TaskGroups, type BoardMilestone, type BoardTask } from '../src/ui/board';

// VM-002 board pieces (SET-29, SET-30). These replace the VM-005 T010 milestone-section tests, which SET-30 supersedes
// for this board: "shows the three status columns with counts" (now milestone columns by derived status, and task
// groups inside a card), "follows the milestones with the same columns" (now a separate standalone card with three
// lanes). Kept from them, unchanged in substance: the collapsed card still shows name, target date, overdue days,
// vendors, progress and task count; no control marks a milestone done; the Move menu offers the other two statuses by
// keyboard; a failed save keeps the task with a plain message; drag-and-drop moves a task and a stray drop does nothing.

const tasks: BoardTask[] = [
  { id: 't1', name: 'Measure site', status: 'NOT_STARTED' },
  { id: 't2', name: 'Order tiles', status: 'IN_PROGRESS' },
  { id: 't3', name: 'Approve layout', status: 'DONE' },
];
const milestone: BoardMilestone = {
  id: 'm1',
  name: 'Kitchen',
  status: 'IN_PROGRESS',
  target_date: '2026-12-20',
  overdue_days: 3,
  responsible_kind: 'VENDORS',
  vendors: [{ id: 'v1', name: 'Fresh Tiles', archived: false }, { id: 'v2', name: 'Wood Works', archived: false }],
  progress: { done: 1, total: 3, percent: 33 },
  tasks,
};

function transfer() {
  const data = new Map<string, string>();
  return { setData: (key: string, value: string) => data.set(key, value), getData: (key: string) => data.get(key) ?? '', effectAllowed: '', dropEffect: '' };
}

describe('milestone card (SET-30; VM-002-FR-024, FR-029, FR-033)', () => {
  it('shows name, target date, overdue days, progress bar and count, and vendors while its tasks are closed', () => {
    render(<MilestoneCard milestone={milestone} href="#/m1" onMove={async () => true} />);
    const card = screen.getByRole('article', { name: 'Kitchen' });
    expect(within(card).getByRole('link', { name: 'Kitchen' })).toHaveAttribute('href', '#/m1');
    expect(within(card).getByText('Target 20 Dec 2026')).toBeInTheDocument();
    expect(within(card).getByText('3 days overdue')).toHaveClass('tone-late');
    expect(within(card).getByText('33%')).toBeInTheDocument();
    expect(within(card).getByText('1 of 3 tasks done')).toBeInTheDocument();
    expect(within(card).getByText('Fresh Tiles, Wood Works')).toBeInTheDocument();
    expect(within(card).getByRole('button', { name: '3 tasks' })).toHaveAttribute('aria-expanded', 'false');
    expect(within(card).queryByText('Measure site')).toBeNull();
  });

  it('expands to its tasks grouped Not Started, In Progress and Done, with no date or overdue flag on a task', async () => {
    render(<MilestoneCard milestone={milestone} href="#/m1" onMove={async () => true} />);
    await userEvent.click(screen.getByRole('button', { name: '3 tasks' }));
    for (const [group, name] of [['Not Started', 'Measure site'], ['In Progress', 'Order tiles'], ['Done', 'Approve layout']] as const) {
      const region = screen.getByRole('region', { name: `Kitchen: ${group}` });
      expect(within(region).getByText(name)).toBeInTheDocument();
      expect(within(region).getByText(`${group} (1)`)).toBeInTheDocument();
    }
    const row = screen.getByText('Measure site').closest('.task-card') as HTMLElement;
    expect(row.textContent).not.toMatch(/overdue|\d{4}|Dec/i);
  });

  it('shows "No target date", "No tasks yet" and "Not assigned" for an empty undated milestone, at 0% (FR-003)', () => {
    render(<MilestoneCard milestone={{ ...milestone, name: 'Handover', target_date: null, overdue_days: null, responsible_kind: 'NONE', vendors: [], progress: { done: 0, total: 0, percent: 0 }, tasks: [] }} href="#" onMove={async () => true} />);
    expect(screen.getByText('No target date')).toBeInTheDocument();
    expect(screen.getByText('No tasks yet')).toBeInTheDocument();
    expect(screen.getByText('Not assigned')).toBeInTheDocument();
    expect(screen.getByText('0%')).toBeInTheDocument();
  });

  it('cannot be dragged and offers no control to mark the milestone done or set progress (FR-031, VM-005-FR-035)', () => {
    render(<MilestoneCard milestone={milestone} href="#" onMove={async () => true} />);
    const card = screen.getByRole('article', { name: 'Kitchen' });
    expect(card).not.toHaveAttribute('draggable');
    expect(within(card).getAllByRole('button').map((button) => button.textContent)).toEqual(['3 tasks']);
    expect(screen.queryByRole('button', { name: /complete|mark .*done|progress/i })).toBeNull();
  });
});

describe('board columns (SET-29)', () => {
  it('places each milestone card in the column of its derived status, with counts', () => {
    const done = { ...milestone, id: 'm2', name: 'Civil works', status: 'COMPLETED' as const, overdue_days: null };
    const waiting = { ...milestone, id: 'm3', name: 'Painting', status: 'NOT_STARTED' as const, overdue_days: null };
    render(<BoardColumns milestones={[milestone, done, waiting]} hrefFor={(id) => `#/${id}`} onMove={async () => true} />);
    const columns = ['Not Started', 'In Progress', 'Completed'].map((name) => screen.getByRole('region', { name: new RegExp(`^${name}`) }));
    expect(columns.map((column) => within(column).getAllByRole('article').map((card) => card.getAttribute('aria-labelledby')))).toEqual([
      ['milestone-name-m3'],
      ['milestone-name-m1'],
      ['milestone-name-m2'],
    ]);
    expect(within(columns[2]).getByText('1')).toHaveClass('count-badge');
  });

  it('opens the linked milestone with its tasks shown', () => {
    render(<BoardColumns milestones={[milestone]} hrefFor={(id) => `#/${id}`} openId="m1" onMove={async () => true} />);
    expect(screen.getByRole('button', { name: '3 tasks' })).toHaveAttribute('aria-expanded', 'true');
  });
});

describe('moving a task (VM-002-FR-022, FR-023; VM-005-FR-034)', () => {
  it('offers the other two statuses in an action menu, operable by keyboard', async () => {
    const onMove = vi.fn(async () => true);
    render(<TaskGroups owner="Kitchen" tasks={tasks} onMove={onMove} />);
    const action = screen.getByRole('button', { name: 'Move Measure site' });
    action.focus();
    await userEvent.keyboard('{Enter}');
    const menu = screen.getByRole('menu', { name: 'Move Measure site' });
    expect(within(menu).getAllByRole('menuitem').map((item) => item.textContent)).toEqual(['In Progress', 'Done']);
    await userEvent.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).toBeNull();
    expect(action).toHaveFocus();
    await userEvent.click(action);
    await userEvent.click(screen.getByRole('menuitem', { name: 'Done' }));
    expect(onMove).toHaveBeenCalledWith(tasks[0], 'DONE');
  });

  it('keeps the task in its group with a plain message when the save fails', async () => {
    render(<TaskGroups owner="Kitchen" tasks={tasks} onMove={async () => false} />);
    await userEvent.click(screen.getByRole('button', { name: 'Move Order tiles' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Done' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Order tiles could not be moved. It stays in In Progress.');
    expect(within(screen.getByRole('region', { name: 'Kitchen: In Progress' })).getByText('Order tiles')).toBeInTheDocument();
  });

  it('moves by drag and drop onto another group; a drop outside any group or on its own group changes nothing', () => {
    const onMove = vi.fn(async () => true);
    render(<TaskGroups owner="Kitchen" tasks={tasks} onMove={onMove} />);
    const row = screen.getByText('Measure site').closest('.task-card') as HTMLElement;
    expect(row).toHaveAttribute('draggable', 'true');
    const dataTransfer = transfer();
    fireEvent.dragStart(row, { dataTransfer });
    fireEvent.drop(document.body, { dataTransfer });
    fireEvent.drop(screen.getByRole('region', { name: 'Kitchen: Not Started' }), { dataTransfer });
    expect(onMove).not.toHaveBeenCalled();
    fireEvent.dragOver(screen.getByRole('region', { name: 'Kitchen: Done' }), { dataTransfer });
    fireEvent.drop(screen.getByRole('region', { name: 'Kitchen: Done' }), { dataTransfer });
    expect(onMove).toHaveBeenCalledWith(tasks[0], 'DONE');
  });

  it('takes a drop on an empty group', () => {
    const onMove = vi.fn(async () => true);
    render(<TaskGroups owner="Kitchen" tasks={[tasks[0]]} onMove={onMove} />);
    const dataTransfer = transfer();
    fireEvent.dragStart(screen.getByText('Measure site').closest('.task-card') as HTMLElement, { dataTransfer });
    fireEvent.drop(screen.getByRole('region', { name: 'Kitchen: In Progress' }), { dataTransfer });
    expect(onMove).toHaveBeenCalledWith(tasks[0], 'IN_PROGRESS');
  });
});

describe('standalone tasks (SET-30; VM-002-FR-021, FR-015)', () => {
  it('sit in their own card, marked as not in a milestone, Firm team, with three lanes', () => {
    render(<StandaloneCard tasks={[{ id: 's1', name: 'Site photos', status: 'NOT_STARTED' }, { id: 's2', name: 'Utility access', status: 'DONE' }]} onMove={async () => true} />);
    const card = screen.getByRole('region', { name: 'Standalone tasks' });
    expect(card).toHaveClass('standalone-card');
    expect(within(card).getByText('Not in a milestone')).toBeInTheDocument();
    expect(within(card).getByText('Firm team · 1 of 2 tasks done')).toBeInTheDocument();
    expect(['Not Started', 'In Progress', 'Done'].map((lane) => within(card).getByRole('region', { name: `Standalone tasks: ${lane}` }))).toHaveLength(3);
    expect(within(card).getByText('No tasks')).toBeInTheDocument();
  });
});
