import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ProjectDetail } from '../src/pages/project-detail';
import { collectNotices } from './notices';

function json(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, statusText: '', headers: { get: () => 'application/json' }, json: async () => body };
}

function badgeText(text: string) {
  return (_content: string, element: Element | null) => Boolean(element?.classList.contains('status-badge') && element.textContent === text);
}

const history = { record: { created_at: '2026-10-24T05:00:00.000Z', created_by: { id: 'u1', name: 'Asha' }, updated_at: '2026-10-24T05:00:00.000Z', updated_by: { id: 'u1', name: 'Asha' } }, entries: [] };

// VM-004-FR-018: the overview's next milestones, with their VM-002 figures (replaces the Feature 004 upcoming items).
function upcomingMilestone(index: number, target: string, extra: Record<string, unknown> = {}) {
  return { id: `m${index}`, name: `Milestone ${index}`, target_date: target, status: 'NOT_STARTED', progress: { done: 0, total: 3, percent: 0 }, overdue_days: null, responsible_kind: 'VENDORS', vendors: [{ id: 'v1', name: 'Sri Electricals', archived: false }], ...extra };
}

function project(overrides: Record<string, unknown> = {}) {
  return {
    id: 'p1', name: 'Lake House', status: 'ACTIVE', archived: false, client_name: 'Mehta Family', site_location: 'Pune', description: 'Lakeside home',
    start_date: '2026-11-01', expected_completion_date: '2026-12-20', health: 'DELAYED',
    progress: { done: 12, total: 20, percent: 60 }, overdue_count: 2, completed_on: null,
    // Target dates 2026-11-02 to 2026-11-06, so none equals the start date shown in the same overview.
    upcoming: [1, 2, 3, 4, 5].map((index) => upcomingMilestone(index, `2026-11-0${index + 1}`, index === 1 ? { status: 'IN_PROGRESS', overdue_days: 31, progress: { done: 1, total: 3, percent: 33 }, vendors: [{ id: 'v1', name: 'Sri Electricals', archived: false }, { id: 'v2', name: 'AquaFix Plumbing', archived: false }] } : {})),
    links: [], past_links: [], schedules: [],
    ...overrides,
  };
}

const timelineItem = {
  id: 't1', item_type: 'ACTIVITY', name: 'Tiling', description: null, planned_date: null, deadline: '2026-12-22',
  responsible: { kind: 'NONE', vendor: null, label: 'No responsible party' }, status: 'NOT_STARTED', last_update_on: null, done_on: null,
  archived: false, flags: [], after_project_completion: true,
};

const emptyBoard = {
  project: { id: 'p1', name: 'Lake House', status: 'ACTIVE', archived: false, expected_completion_date: '2026-12-20' },
  today: '2026-11-01', progress: { done: 0, total: 0, percent: 0 },
  summary: { milestones_total: 0, milestones_completed: 0, overdue_milestones: 0, tasks_total: 0, tasks_done: 0 },
  milestones: [], archived_milestones: [], standalone_tasks: [], archived_tasks: [], recent_changes: [], delays: [], coordination_issues: [],
};

function mockFetch(body: unknown, items: unknown[] = [timelineItem]) {
  const fetchMock = vi.fn(async (input: RequestInfo, init?: RequestInit) => {
    const url = String(input);
    if (url.startsWith('/api/history?')) return json(200, history);
    if (url === '/api/projects/p1' && init?.method === 'PATCH') return json(200, { ...(body as object), ...JSON.parse(String(init.body)) });
    if (url === '/api/projects/p1') return json(200, body);
    if (url === '/api/auth/me') return json(200, { id: 'u1', name: 'Asha Admin', email: 'admin@example.com', role: 'ADMINISTRATOR' });
    if (url === '/api/projects/p1/client-advances') {
      return json(200, { project: { id: 'p1', name: 'Lake House', client_name: null, archived: false }, net_amount: '0.00', advances: [] });
    }
    if (url === '/api/projects/p1/board') return json(200, emptyBoard);
    if (url.startsWith('/api/projects/p1/timeline')) {
      return json(200, { project: { id: 'p1', name: 'Lake House', archived: false }, items, archived_items: [], delays: [], coordination_issues: [] });
    }
    return json(200, []);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

describe('project overview', () => {
  // VM-004 (FR-018, SET-30, SET-31; approved T024-H; SC-005): replaces "shows the project facts, health, progress,
  // overdue count and up to 5 upcoming items", "says No activities yet" and the after-completion notice. The header and
  // the side column already show completion date, progress, milestones completed and the overdue count.
  it('shows the start date, description and up to 5 open milestones on a dated path, repeating no header figure (FR-018)', async () => {
    mockFetch(project());
    render(<ProjectDetail id="p1" tab="overview" />);
    const overview = await screen.findByRole('region', { name: 'Overview' });
    expect(within(overview).getByText('1 Nov 2026')).toBeInTheDocument();
    expect(within(overview).getByText('Lakeside home')).toBeInTheDocument();
    const path = within(overview).getByRole('list', { name: 'Upcoming milestones' });
    const stops = within(path).getAllByRole('listitem').filter((item) => item.querySelector('.path-top'));
    expect(stops).toHaveLength(5);
    const first = within(stops[0]);
    expect(first.getByRole('link', { name: 'Milestone 1' })).toHaveAttribute('href', '#/projects/p1?tab=board&milestone=m1');
    expect(first.getByText(badgeText('Milestone status: In Progress'))).toBeInTheDocument();
    expect(first.getByText('Overdue 31 days')).toBeInTheDocument();
    expect(first.getByRole('link', { name: 'AquaFix Plumbing' })).toHaveAttribute('href', '#/vendors/v2');
    expect(first.getByRole('link', { name: 'AquaFix Plumbing' }).parentElement).not.toHaveTextContent('Archived');
    expect(stops[0]).toHaveTextContent('Target date 2 Nov 2026');
    expect(stops[0]).toHaveTextContent('1 of 3 tasks done');
    expect(within(overview).getByText(/^Today ·/)).toBeInTheDocument();
    // Nothing the header and side column already show, and no task dates or after-completion notice (FR-032, SET-31).
    expect(within(overview).queryByText(/items? done|overdue items?|Health|Deadline|due after the expected completion date/i)).toBeNull();
  });

  // VM-004 Edge Cases (T035): an archived responsible vendor is still shown on the path, marked Archived.
  it('marks an archived responsible vendor on the milestone path', async () => {
    mockFetch(project({ upcoming: [upcomingMilestone(1, '2026-11-02', { vendors: [{ id: 'v9', name: 'Old Glass Works', archived: true }] })] }));
    render(<ProjectDetail id="p1" tab="overview" />);
    const overview = await screen.findByRole('region', { name: 'Overview' });
    expect(within(overview).getByRole('link', { name: 'Old Glass Works' }).parentElement).toHaveTextContent('Old Glass Works Archived');
  });

  it('says so when there is no open milestone with a target date', async () => {
    mockFetch(project({ progress: { done: 0, total: 0, percent: 0 }, overdue_count: 0, upcoming: [] }));
    render(<ProjectDetail id="p1" tab="overview" />);
    const overview = await screen.findByRole('region', { name: 'Overview' });
    expect(within(overview).getByText(/No open milestones with a target date/)).toBeInTheDocument();
    expect(within(overview).getByRole('link', { name: 'Open the board' })).toHaveAttribute('href', '#/projects/p1?tab=board');
  });

  it('shows when a Completed project was completed, or just "Completed" when history has no date (US5-12, US5-13, VM-001-FR-055)', async () => {
    mockFetch(project({ status: 'COMPLETED', health: 'COMPLETED', completed_on: '2026-12-03', upcoming: [] }));
    const { unmount } = render(<ProjectDetail id="p1" tab="overview" />);
    const overview = await screen.findByRole('region', { name: 'Overview' });
    expect(within(overview).getByText('Completed on')).toBeInTheDocument();
    expect(within(overview).getByText('3 Dec 2026')).toBeInTheDocument();
    unmount();

    mockFetch(project({ status: 'COMPLETED', health: 'COMPLETED', completed_on: null, upcoming: [] }));
    render(<ProjectDetail id="p1" tab="overview" />);
    const again = await screen.findByRole('region', { name: 'Overview' });
    expect(within(again).getByText('Completed', { selector: 'dd' })).toBeInTheDocument();
  });

  it('edits every project field through PATCH (US5-9, Feature 001 T078)', async () => {
    const notices = collectNotices();
    const fetchMock = mockFetch(project());
    // VM-002-FR-018: the project opens on the Board, so a test of the Overview opens that tab.
    render(<ProjectDetail id="p1" tab="overview" />);
    await screen.findByRole('region', { name: 'Overview' });
    const form = within(screen.getByRole('form', { name: 'Edit project' }));
    expect(form.getByLabelText('Name')).toHaveValue('Lake House');
    expect(form.getByLabelText('Start date')).toHaveValue('2026-11-01');
    await userEvent.clear(form.getByLabelText('Client name'));
    await userEvent.type(form.getByLabelText('Client name'), 'Mehta Trust');
    await userEvent.clear(form.getByLabelText('Expected completion date'));
    await userEvent.type(form.getByLabelText('Expected completion date'), '2026-12-31');
    await userEvent.click(form.getByRole('button', { name: 'Save changes' }));
    const patch = fetchMock.mock.calls.find(([url, init]) => String(url) === '/api/projects/p1' && init?.method === 'PATCH');
    expect(JSON.parse(String(patch![1]!.body))).toEqual({
      name: 'Lake House', client_name: 'Mehta Trust', site_location: 'Pune', description: 'Lakeside home', status: 'ACTIVE',
      start_date: '2026-11-01', expected_completion_date: '2026-12-31',
    });
    expect(notices).toEqual(['Project updated']);
  });

  // VM-002 T019, T029 supersede the per-item marker on the former Timeline tab: that tab is now the Board's read-only
  // "Earlier timeline records" (SET-28). The Overview's count of items due after completion (FR-015b) is kept.
  // SET-31 (SC-005): replaces "says how many items are due after the project completion date". The notice is excluded
  // from VM-004: even with milestones after the expected completion date, the overview shows no such notice.
  it('shows no notice about milestones after the expected completion date (SET-31)', async () => {
    mockFetch(project({ expected_completion_date: '2026-11-03' }));
    render(<ProjectDetail id="p1" tab="overview" />);
    const overview = await screen.findByRole('region', { name: 'Overview' });
    expect(within(overview).getAllByRole('link', { name: /Milestone \d/ })).toHaveLength(5);
    expect(screen.queryByText(/after the expected completion date/)).toBeNull();
  });

  // VM-002 T013 supersedes the empty Timeline tab: an empty Board says so and offers to add, with focus in the form.
  it('says the board is empty and offers to add a milestone, focusing the form (FR-031)', async () => {
    mockFetch(project({ upcoming: [], progress: { done: 0, total: 0, percent: 0 } }), []);
    render(<ProjectDetail id="p1" />);
    const board = await screen.findByRole('region', { name: 'Milestones and tasks' });
    expect(within(board).getByText(/No milestones or tasks yet/)).toBeInTheDocument();
    await userEvent.click(within(board).getByRole('button', { name: 'Add milestone' }));
    expect(within(screen.getByRole('form', { name: 'Add milestone' })).getByLabelText('Name')).toHaveFocus();
  });
});
