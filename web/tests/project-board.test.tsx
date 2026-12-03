import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProjectBoard, type BoardData } from '../src/pages/project-board';
import { ProjectDetail } from '../src/pages/project-detail';

// VM-002 T013, T016, T019 (SET-28 to SET-30; FR-018 to FR-032, FR-037; VM-005-FR-028, FR-039): the Board tab against
// stubbed API answers. The API rules themselves are tested in api/tests.

function json(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, statusText: '', headers: { get: () => 'application/json' }, json: async () => body };
}

const vendor = (id: string, name: string, archived = false) => ({ id, name, archived });
const task = (id: string, name: string, status: 'NOT_STARTED' | 'IN_PROGRESS' | 'DONE', milestoneId: string | null) => ({
  id, name, status, project_id: 'p1', milestone_id: milestoneId, description: null, archived: false,
  responsible: milestoneId ? { kind: 'VENDORS' as const, vendors: [vendor('v1', 'Sri Electricals')] } : { kind: 'FIRM_TEAM' as const, vendors: [] },
});
const milestone = (input: Partial<BoardData['milestones'][number]> & { id: string; name: string }) => ({
  description: null, target_date: null, status: 'NOT_STARTED' as const, overdue_days: null, responsible_kind: 'NONE' as const, vendors: [],
  progress: { done: 0, total: 0, percent: 0 }, archived: false, tasks: [], ...input,
});

function board(): BoardData {
  return {
    project: { id: 'p1', name: 'Lakeside villa', status: 'ACTIVE', archived: false, expected_completion_date: '2026-12-20' },
    today: '2026-12-02',
    progress: { done: 10, total: 20, percent: 50 },
    summary: { milestones_total: 5, milestones_completed: 1, overdue_milestones: 1, tasks_total: 20, tasks_done: 10 },
    milestones: [
      milestone({ id: 'm1', name: 'Civil works', target_date: '2026-09-30', status: 'COMPLETED', responsible_kind: 'VENDORS', vendors: [vendor('v3', 'BuildRight')], progress: { done: 1, total: 1, percent: 100 }, tasks: [task('t1', 'Plastering', 'DONE', 'm1')] }),
      milestone({
        id: 'm2', name: 'Electrical, plumbing', target_date: '2026-11-20', status: 'IN_PROGRESS', overdue_days: 12, responsible_kind: 'VENDORS',
        vendors: [vendor('v1', 'Sri Electricals'), vendor('v2', 'AquaFix Plumbing')], progress: { done: 1, total: 2, percent: 50 },
        tasks: [task('t2', 'Concealed wiring', 'IN_PROGRESS', 'm2'), task('t3', 'Ground floor wiring', 'DONE', 'm2')],
      }),
      milestone({ id: 'm3', name: 'Modular kitchen', target_date: '2026-12-15', responsible_kind: 'VENDORS', vendors: [vendor('v4', 'Modular Works')] }),
      milestone({ id: 'm4', name: 'Handover' }),
    ],
    archived_milestones: [milestone({ id: 'm5', name: 'Site office setup', target_date: '2026-07-15', status: 'COMPLETED', archived: true, responsible_kind: 'FIRM_TEAM' })],
    standalone_tasks: [task('s1', 'Arrange site cleaning', 'NOT_STARTED', null)],
    archived_tasks: [],
    recent_changes: [],
    delays: [],
    coordination_issues: [],
  };
}

const legacy = {
  items: [
    { id: 'i1', item_type: 'ACTIVITY', name: 'Concealed wiring, first floor', deadline: '2026-11-18', responsible: { label: 'Sri Electricals' }, status: 'IN_PROGRESS', last_update_on: '2026-11-17', latest_note: 'Waiting for conduit', archived: false, converted_to: { kind: 'TASK', task: { id: 't2', name: 'Concealed wiring' }, milestone: { id: 'm2', name: 'Electrical, plumbing' } } },
    { id: 'i2', item_type: 'MILESTONE', name: 'Civil work complete', deadline: '2026-09-30', responsible: { label: 'BuildRight' }, status: 'NOT_STARTED', last_update_on: null, latest_note: null, archived: false, converted_to: { kind: 'MILESTONE', task: null, milestone: { id: 'm1', name: 'Civil works' } } },
  ],
  archived_items: [
    { id: 'i3', item_type: 'ACTIVITY', name: 'Old snag walk', deadline: '2026-07-01', responsible: { label: 'Firm team' }, status: 'DONE', last_update_on: '2026-07-01', latest_note: null, archived: true, converted_to: null },
  ],
};

function stubApi(extra: (url: string, init?: RequestInit) => ReturnType<typeof json> | undefined = () => undefined) {
  const fetchMock = vi.fn(async (input: RequestInfo, init?: RequestInit) => {
    const url = String(input);
    const answered = extra(url, init);
    if (answered) return answered;
    if (url === '/api/projects/p1/timeline') return json(200, { project: { id: 'p1', name: 'Lakeside villa', archived: false }, ...legacy, delays: [], coordination_issues: [] });
    if (url.endsWith('/history')) return json(200, { status_changes: [] });
    return json(200, {});
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function renderBoard(props: Partial<Parameters<typeof ProjectBoard>[0]> = {}) {
  const onChanged = vi.fn();
  render(<ProjectBoard projectId="p1" board={board()} linked={[vendor('v1', 'Sri Electricals'), vendor('v2', 'AquaFix Plumbing')]} view="board" onChanged={onChanged} {...props} />);
  return onChanged;
}

afterEach(() => vi.restoreAllMocks());

describe('Board view (T013, T016; SET-29, SET-30)', () => {
  it('puts each milestone in the column of its derived status, with standalone tasks in their own card', async () => {
    stubApi();
    renderBoard();
    const column = (name: string) => screen.getByRole('region', { name: new RegExp(`^${name}`) });
    expect(within(column('Not Started')).getAllByRole('article').map((card) => card.textContent?.split('No target')[0].split('Target')[0])).toEqual(['Modular kitchen', 'Handover']);
    expect(within(column('In Progress')).getByRole('link', { name: 'Electrical, plumbing' })).toHaveAttribute('href', '#/projects/p1?tab=board&milestone=m2');
    expect(within(column('Completed')).getByRole('link', { name: 'Civil works' })).toBeInTheDocument();
    expect(within(column('In Progress')).getByText('12 days overdue')).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Standalone tasks' })).toHaveTextContent('Firm team · 0 of 1 tasks done');
    expect(screen.queryByRole('button', { name: /group by|full ?screen/i })).toBeNull();
  });

  it('moves a task to Done, names it with the project progress (VM-005-FR-028), and reloads', async () => {
    const notices: string[] = [];
    window.addEventListener('notify', (event) => notices.push((event as CustomEvent<string>).detail));
    const fetchMock = stubApi((url) => (url === '/api/tasks/t2/status' ? json(200, { project_progress: { done: 11, total: 20 } }) : undefined));
    const onChanged = renderBoard({ milestoneId: undefined });
    await userEvent.click(screen.getByRole('button', { name: '2 tasks' }));
    await userEvent.click(screen.getByRole('button', { name: 'Move Concealed wiring' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Done' }));
    const call = fetchMock.mock.calls.find(([url]) => url === '/api/tasks/t2/status')!;
    expect(JSON.parse(String((call[1] as RequestInit).body))).toEqual({ status: 'DONE' });
    expect(notices.at(-1)).toBe('Concealed wiring moved to Done. 11 of 20 tasks done.');
    expect(onChanged).toHaveBeenCalled();
  });

  it('keeps the task where it was with a message when the move is refused', async () => {
    stubApi((url) => (url === '/api/tasks/t2/status' ? json(409, { message: 'This task is archived.', code: 'TASK_ARCHIVED' }) : undefined));
    renderBoard({ milestoneId: 'm2' });
    await userEvent.click(screen.getByRole('button', { name: 'Move Concealed wiring' }));
    await userEvent.click(screen.getByRole('menuitem', { name: 'Not Started' }));
    expect(await screen.findByRole('alert')).toHaveTextContent('Concealed wiring could not be moved. It stays in In Progress.');
  });

  it('adds a task under a milestone or standalone, with no date field (FR-008, FR-014)', async () => {
    const fetchMock = stubApi((url, init) => (url === '/api/projects/p1/tasks' && init?.method === 'POST' ? json(201, { id: 'new' }) : undefined));
    const onChanged = renderBoard();
    await userEvent.click(screen.getByRole('button', { name: 'Add task' }));
    const form = screen.getByRole('form', { name: 'Add task' });
    expect(within(form).getByLabelText('Name')).toHaveFocus();
    expect(within(form).queryByLabelText(/date|deadline/i)).toBeNull();
    expect(within(form).getAllByRole('option').map((option) => option.textContent)).toEqual(['Standalone task (Firm team)', 'Civil works', 'Electrical, plumbing', 'Modular kitchen', 'Handover']);
    await userEvent.type(within(form).getByLabelText('Name'), 'Fix switches');
    await userEvent.selectOptions(within(form).getByLabelText('Milestone'), 'm2');
    await userEvent.click(within(form).getByRole('button', { name: 'Add task' }));
    const call = fetchMock.mock.calls.find(([url, init]) => url === '/api/projects/p1/tasks' && (init as RequestInit)?.method === 'POST')!;
    expect(JSON.parse(String((call[1] as RequestInit).body))).toEqual({ name: 'Fix switches', description: null, milestone_id: 'm2' });
    expect(onChanged).toHaveBeenCalled();
  });

  it('adds a milestone with an optional target date and shows field messages from a refusal', async () => {
    stubApi((url, init) => (url === '/api/projects/p1/milestones' && init?.method === 'POST' ? json(400, { message: 'Check the highlighted fields.', fields: { name: 'Name is required.' } }) : undefined));
    renderBoard();
    await userEvent.click(screen.getByRole('button', { name: 'Add milestone' }));
    const form = screen.getByRole('form', { name: 'Add milestone' });
    expect(within(form).getByLabelText('Target date')).toHaveAttribute('type', 'date');
    await userEvent.click(within(form).getByRole('button', { name: 'Add milestone' }));
    expect(await within(form).findByText('Name is required.')).toBeInTheDocument();
    expect(within(form).getByLabelText('Name')).toHaveAttribute('aria-invalid', 'true');
  });

  it('shows no add or move controls on an archived project (FR-010)', () => {
    stubApi();
    render(<ProjectBoard projectId="p1" board={{ ...board(), project: { ...board().project, archived: true } }} linked={[]} view="board" onChanged={vi.fn()} />);
    expect(screen.queryByRole('button', { name: 'Add task' })).toBeNull();
    expect(screen.getByText(/This project is archived/)).toBeInTheDocument();
  });
});

describe('List and timeline view (T019; FR-032, SET-29)', () => {
  it('groups milestones by target month, undated last, with status, progress and responsible vendors', () => {
    stubApi();
    renderBoard({ view: 'list' });
    const table = screen.getByRole('table', { name: 'Milestones by target date' });
    expect(within(table).getAllByRole('columnheader').map((cell) => cell.textContent)).toEqual(['Milestone', 'Target date', 'Status', 'Progress', 'Responsible']);
    const months = within(table).getAllByRole('rowheader').map((cell) => cell.textContent);
    expect(months).toEqual(['September 2026', 'November 2026', 'December 2026', 'No target date']);
    const row = within(table).getByRole('link', { name: 'Electrical, plumbing' }).closest('tr') as HTMLElement;
    expect(row).toHaveTextContent('20 Nov 2026');
    expect(row).toHaveTextContent('In Progress12 days overdue');
    expect(row).toHaveTextContent('1 of 2 tasks done');
    expect(row).toHaveTextContent('Sri Electricals, AquaFix Plumbing');
    const handover = within(table).getByRole('link', { name: 'Handover' }).closest('tr') as HTMLElement;
    expect(handover).toHaveTextContent('Not set');
    expect(handover).toHaveTextContent('No tasks yet');
    expect(handover).toHaveTextContent('Not assigned');
  });

  it('keeps archived milestones readable in their own section (US7-4)', async () => {
    stubApi();
    renderBoard({ view: 'list' });
    const toggle = screen.getByRole('button', { name: 'Archived milestones (1)' });
    expect(toggle).toHaveAttribute('aria-expanded', 'false');
    await userEvent.click(toggle);
    expect(within(screen.getByRole('table', { name: 'Archived milestones' })).getByText('Not counted (archived)')).toBeInTheDocument();
  });

  it('uses Milestone and Task wording, never activity, item or task deadline (VM-005-FR-039)', async () => {
    stubApi();
    renderBoard({ view: 'list', earlierOpen: true });
    await screen.findByRole('table', { name: /./, hidden: false });
    expect(document.body.textContent).not.toMatch(/activit|deadline|\bitems?\b/i);
  });
});

describe('Earlier timeline records (SET-28 to SET-30)', () => {
  it('is collapsed by default on the Board and the List view, read-only, with its count', async () => {
    for (const view of ['board', 'list'] as const) {
      stubApi();
      const { unmount } = render(<ProjectBoard projectId="p1" board={board()} linked={[]} view={view} onChanged={vi.fn()} />);
      const toggle = await screen.findByRole('button', { name: 'Earlier timeline records (3)' });
      expect(toggle).toHaveAttribute('aria-expanded', 'false');
      expect(screen.getByText('Read-only')).toBeInTheDocument();
      unmount();
    }
  });

  it('opens to every record, with due date, latest update and where it now lives on the board, and no change control', async () => {
    stubApi();
    renderBoard();
    await userEvent.click(await screen.findByRole('button', { name: 'Earlier timeline records (3)' }));
    const section = screen.getByRole('region', { name: 'Earlier timeline records (3)' });
    const rows = within(section).getAllByRole('row').slice(1);
    const cell = (row: HTMLElement, label: string) => row.querySelector(`td[data-label="${label}"]`)!.textContent!.trim();
    expect(['Record', 'Kind', 'Due date', 'Responsible', 'Latest update'].map((label) => cell(rows[0], label))).toEqual([
      'Concealed wiring, first floor', 'Task', '18 Nov 2026', 'Sri Electricals', 'In Progress · 17 Nov 2026 · “Waiting for conduit”',
    ]);
    expect(within(rows[0]).getByRole('link', { name: 'Electrical, plumbing' })).toHaveAttribute('href', '#/projects/p1?tab=board&milestone=m2');
    expect(within(rows[0]).getByRole('link', { name: 'Concealed wiring' })).toHaveAttribute('href', '#/projects/p1?tab=board&task=t2');
    expect(rows[1]).toHaveTextContent('Milestone');
    expect(rows[1]).toHaveTextContent('No update recorded');
    expect(rows[2]).toHaveTextContent('Archived');
    expect(rows[2]).toHaveTextContent('Not converted (archived)');
    expect(within(section).queryByRole('button', { name: /edit|delete|archive|restore|add/i })).toBeNull();
  });
});

describe('milestone and task panels (FR-004, FR-028, FR-037)', () => {
  it('opens a milestone with its incomplete tasks, responsibility from linked vendors and automatic status history', async () => {
    stubApi((url) => (url === '/api/milestones/m2/history'
      ? json(200, { status_changes: [{ id: 'c1', old_status: 'NOT_STARTED', new_status: 'IN_PROGRESS', automatic: true, trigger_task: { id: 't2', name: 'Concealed wiring' }, created_at: '2026-11-20T05:00:00.000Z', created_by: { id: 'u1', name: 'Asha Admin' } }] })
      : undefined));
    renderBoard({ milestoneId: 'm2' });
    const panel = screen.getByRole('region', { name: 'Milestone: Electrical, plumbing' });
    expect(within(panel).getByRole('heading', { name: 'Milestone: Electrical, plumbing' })).toHaveFocus();
    expect(within(panel).getByText('12 days overdue')).toBeInTheDocument();
    expect(within(within(panel).getByRole('region', { name: 'Tasks' })).getByText('Concealed wiring')).toBeInTheDocument();
    expect(within(panel).getByRole('checkbox', { name: 'Sri Electricals' })).toBeChecked();
    expect(within(panel).getByRole('checkbox', { name: 'AquaFix Plumbing' })).toBeChecked();
    expect(await within(panel).findByText(/automatic, after a change to Concealed wiring/)).toBeInTheDocument();
    expect(within(panel).queryByRole('button', { name: /mark .*complete|set progress/i })).toBeNull();
  });

  it('asks before archiving a milestone, saying nothing is deleted', async () => {
    const fetchMock = stubApi();
    renderBoard({ milestoneId: 'm3' });
    await userEvent.click(screen.getByRole('button', { name: 'Archive milestone' }));
    const dialog = screen.getByRole('dialog', { name: 'Archive Modular kitchen?' });
    expect(dialog).toHaveTextContent('Nothing is deleted');
    await userEvent.click(within(dialog).getByRole('button', { name: 'Cancel' }));
    expect(fetchMock.mock.calls.some(([url]) => String(url).endsWith('/archive'))).toBe(false);
  });

  it('records a delay on a task from its panel', async () => {
    const fetchMock = stubApi((url, init) => (url === '/api/projects/p1/delays' && init?.method === 'POST' ? json(201, {}) : undefined));
    renderBoard({ taskId: 't2' });
    const panel = screen.getByRole('region', { name: 'Task: Concealed wiring' });
    await userEvent.type(within(panel).getByLabelText('Reason'), 'Conduit delivery late');
    await userEvent.click(within(panel).getByRole('button', { name: 'Record delay' }));
    const call = fetchMock.mock.calls.find(([url]) => url === '/api/projects/p1/delays')!;
    expect(JSON.parse(String((call[1] as RequestInit).body))).toEqual({ reason: 'Conduit delivery late', task_id: 't2' });
  });
});

describe('archived records stay readable (T039, T040; FR-006, FR-011)', () => {
  it('lists archived standalone tasks and restores one', async () => {
    const fetchMock = stubApi((url, init) => (url === '/api/tasks/s9/restore' && init?.method === 'POST' ? json(200, {}) : undefined));
    const data = { ...board(), archived_tasks: [{ ...task('s9', 'Old site photos', 'DONE', null), archived: true, milestone_name: null }] };
    const onChanged = vi.fn();
    render(<ProjectBoard projectId="p1" board={data} linked={[]} view="board" onChanged={onChanged} />);
    await userEvent.click(screen.getByRole('button', { name: 'Archived standalone tasks (1)' }));
    expect(screen.getByRole('link', { name: 'Old site photos' })).toHaveAttribute('href', '#/projects/p1?tab=board&task=s9');
    await userEvent.click(screen.getByRole('button', { name: 'Restore Old site photos' }));
    expect(fetchMock.mock.calls.some(([url]) => url === '/api/tasks/s9/restore')).toBe(true);
    expect(onChanged).toHaveBeenCalled();
  });

  it('marks an archived responsible vendor by name on the card and in the list', async () => {
    stubApi();
    const data = board();
    data.milestones[1].vendors = [vendor('v1', 'Sri Electricals', true), vendor('v2', 'AquaFix Plumbing')];
    const { unmount } = render(<ProjectBoard projectId="p1" board={data} linked={[]} view="board" onChanged={vi.fn()} />);
    expect(screen.getByRole('article', { name: 'Electrical, plumbing' })).toHaveTextContent('Sri Electricals (archived), AquaFix Plumbing');
    unmount();
    render(<ProjectBoard projectId="p1" board={data} linked={[]} view="list" onChanged={vi.fn()} />);
    expect(screen.getByRole('link', { name: 'Electrical, plumbing' }).closest('tr')).toHaveTextContent('Sri Electricals (archived), AquaFix Plumbing');
  });
});

describe('opening the project at an earlier timeline record (formerly the Timeline tab)', () => {
  it('opens the List and timeline view with the earlier records shown and the record marked', async () => {
    vi.stubGlobal('fetch', vi.fn(async (input: RequestInfo) => {
      const url = String(input);
      if (url === '/api/projects/p1') return json(200, { id: 'p1', name: 'Lakeside villa', status: 'ACTIVE', archived: false, links: [], past_links: [], schedules: [] });
      if (url === '/api/projects/p1/board') return json(200, board());
      if (url === '/api/projects/p1/timeline') return json(200, { project: { id: 'p1', name: 'Lakeside villa', archived: false }, ...legacy, delays: [], coordination_issues: [] });
      return json(200, []);
    }));
    Element.prototype.scrollIntoView = vi.fn();
    render(<ProjectDetail id="p1" itemId="i2" />);
    expect(await screen.findByRole('table', { name: 'Milestones by target date' })).toBeInTheDocument();
    const toggle = await screen.findByRole('button', { name: 'Earlier timeline records (3)' });
    expect(toggle).toHaveAttribute('aria-expanded', 'true');
    expect(document.getElementById('earlier-i2')).toHaveClass('is-highlighted');
  });
});
