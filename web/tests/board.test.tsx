import { fireEvent, render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MilestoneSection, StandaloneSection, type BoardMilestone, type BoardTask } from '../src/ui/board';

// VM-005 T010 (FR-033 to FR-037): the shared board pieces VM-002 builds its Kanban tab with (SET-17). Component tests
// only; VM-002 tests the board against its API.

const tasks: BoardTask[] = [
  { id: 't1', name: 'Measure site', status: 'NOT_STARTED' },
  { id: 't2', name: 'Order tiles', status: 'IN_PROGRESS' },
  { id: 't3', name: 'Approve layout', status: 'DONE' },
];
const milestone: BoardMilestone = {
  id: 'm1',
  name: 'Kitchen',
  status: 'IN_PROGRESS',
  status_label: 'In Progress',
  target_date: '2026-12-20',
  overdue_days: 3,
  vendors: ['Fresh Tiles', 'Wood Works'],
  progress: { done: 1, total: 3 },
};

describe('milestone section (FR-033, FR-035, FR-036)', () => {
  it('shows name, status, target date, overdue days, vendors, progress and task count while collapsed', async () => {
    render(<MilestoneSection milestone={milestone} tasks={tasks} onMove={async () => true} />);
    const toggle = screen.getByRole('button', { name: /Kitchen/ });
    await userEvent.click(toggle);
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    const head = toggle.closest('.milestone-head') as HTMLElement;
    expect(within(head).getByText('In Progress')).toHaveClass('tone-underway');
    expect(within(head).getByText('Target 20 Dec 2026')).toBeInTheDocument();
    expect(within(head).getByText('3 days overdue')).toHaveClass('tone-late');
    expect(within(head).getByText('Fresh Tiles, Wood Works')).toBeInTheDocument();
    expect(within(head).getByText('1 of 3 tasks done')).toBeInTheDocument();
    expect(within(head).getByText('3 tasks')).toBeInTheDocument();
    expect(screen.queryByRole('region', { name: 'Not Started' })).toBeNull();
  });

  it('shows the three status columns with counts, and cards with no date or overdue flag', () => {
    render(<MilestoneSection milestone={milestone} tasks={tasks} onMove={async () => true} />);
    for (const [column, count] of [['Not Started', 1], ['In Progress', 1], ['Done', 1]] as const) {
      const region = screen.getByRole('region', { name: column });
      expect(within(region).getByText(String(count))).toHaveClass('count-badge');
    }
    const card = screen.getByText('Measure site').closest('.task-card') as HTMLElement;
    expect(within(card).getByText('Fresh Tiles, Wood Works')).toBeInTheDocument();
    expect(card.textContent).not.toMatch(/overdue|\d{4}|Dec/i);
  });

  it('offers no control to mark the milestone Done or set progress', () => {
    render(<MilestoneSection milestone={milestone} tasks={tasks} onMove={async () => true} />);
    const head = screen.getByRole('button', { name: /Kitchen/ }).closest('.milestone-head') as HTMLElement;
    expect(within(head).getAllByRole('button')).toHaveLength(1);
    expect(screen.queryByRole('button', { name: /complete|mark .*done/i })).toBeNull();
  });

  it('can start collapsed, as completed milestones may', () => {
    render(<MilestoneSection milestone={{ ...milestone, status: 'COMPLETED', status_label: 'Completed', overdue_days: null }} tasks={tasks} defaultCollapsed onMove={async () => true} />);
    expect(screen.getByRole('button', { name: /Kitchen/ })).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByText(/overdue/)).toBeNull();
  });
});

describe('moving a task (FR-034, FR-037)', () => {
  it('offers the other two statuses in an action menu, operable by keyboard', async () => {
    const onMove = vi.fn(async () => true);
    render(<MilestoneSection milestone={milestone} tasks={tasks} onMove={onMove} />);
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
    expect(onMove).toHaveBeenCalledWith('t1', 'DONE');
  });

  it('keeps the card in its column with a plain message when the save fails', async () => {
    render(<MilestoneSection milestone={milestone} tasks={tasks} onMove={async () => false} />);
    await userEvent.click(screen.getByRole('button', { name: 'Move Order tiles' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Done' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Order tiles could not be moved. It stays in In Progress.');
    expect(within(screen.getByRole('region', { name: 'In Progress' })).getByText('Order tiles')).toBeInTheDocument();
  });

  it('moves by drag and drop onto another column; a drop outside any column changes nothing', () => {
    const onMove = vi.fn(async () => true);
    render(<MilestoneSection milestone={milestone} tasks={tasks} onMove={onMove} />);
    const card = screen.getByText('Measure site').closest('.task-card') as HTMLElement;
    expect(card).toHaveAttribute('draggable', 'true');
    const data = new Map<string, string>();
    const dataTransfer = { setData: (k: string, v: string) => data.set(k, v), getData: (k: string) => data.get(k) ?? '', effectAllowed: '', dropEffect: '' };
    fireEvent.dragStart(card, { dataTransfer });
    fireEvent.drop(document.body, { dataTransfer });
    expect(onMove).not.toHaveBeenCalled();
    fireEvent.dragOver(screen.getByRole('region', { name: 'Done' }), { dataTransfer });
    fireEvent.drop(screen.getByRole('region', { name: 'Done' }), { dataTransfer });
    expect(onMove).toHaveBeenCalledWith('t1', 'DONE');
  });

  it('ignores a drop on the column the card is already in', () => {
    const onMove = vi.fn(async () => true);
    render(<MilestoneSection milestone={milestone} tasks={tasks} onMove={onMove} />);
    const card = screen.getByText('Measure site').closest('.task-card') as HTMLElement;
    const data = new Map<string, string>();
    const dataTransfer = { setData: (k: string, v: string) => data.set(k, v), getData: (k: string) => data.get(k) ?? '' };
    fireEvent.dragStart(card, { dataTransfer });
    fireEvent.drop(screen.getByRole('region', { name: 'Not Started' }), { dataTransfer });
    expect(onMove).not.toHaveBeenCalled();
  });
});

describe('standalone tasks (FR-033, FR-036)', () => {
  it('follows the milestones with the same columns, responsible shown as Firm team', () => {
    render(<StandaloneSection tasks={[{ id: 's1', name: 'Site photos', status: 'NOT_STARTED' }]} onMove={async () => true} />);
    expect(screen.getByRole('heading', { name: 'Standalone Tasks' })).toBeInTheDocument();
    const card = screen.getByText('Site photos').closest('.task-card') as HTMLElement;
    expect(within(card).getByText('Firm team')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Standalone Tasks' })).toBeInTheDocument();
    expect([...document.querySelectorAll('.board-column')].map((column) => column.getAttribute('aria-label'))).toEqual(['Not Started', 'In Progress', 'Done']);
  });
});
