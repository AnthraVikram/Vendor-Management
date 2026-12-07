import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Dashboard } from '../src/pages/dashboard';
import { attention, dashboardBody, feeds, milestones, mockDashboard } from './dashboard-mocks';

// VM-004 US4 (FR-019, FR-020, FR-022, FR-029, FR-032; T019, T032). Replaces the Feature 004 item-based dashboard tests
// ("opens on Overdue and states how many items", "shows each group and every open item under All", "filters by
// project, responsible party and status", "sorts by deadline", "says each group is empty", "lists the projects needing
// attention", "keeps the Missing update and recent delays and issues lists") with the milestone rules that supersede
// them (SC-005).

beforeEach(() => {
  vi.stubGlobal('IntersectionObserver', class { observe() {} disconnect() {} unobserve() {} takeRecords() { return []; } });
});

async function groupRegion(name = 'Overdue') {
  return screen.findByRole('region', { name });
}

function milestoneNames(region: HTMLElement): string[] {
  return within(region).queryAllByRole('row').slice(1).map((row) => row.querySelector('.milestone-name')?.textContent ?? '');
}

describe('dashboard milestone groups (VM-004 US4, FR-019, FR-020)', () => {
  it('opens on Overdue with every group\'s count, most days overdue first, each opening the board at that milestone (US4-1, US4-2)', async () => {
    mockDashboard();
    render(<Dashboard />);
    const overdue = await groupRegion();
    expect(milestoneNames(overdue)).toEqual(['Electrical, plumbing', 'False ceiling']);
    const groups = screen.getByRole('radiogroup', { name: 'Milestone group' });
    expect(within(groups).getByRole('radio', { name: /Overdue\s*2/ })).toBeChecked();
    for (const [label, count] of [['Due today', 1], ['Coming soon', 1], ['Upcoming', 1], ['All', 6]] as const) {
      expect(within(groups).getByRole('radio', { name: new RegExp(`${label}\\s*${count}`) })).toBeInTheDocument();
    }
    const first = within(overdue).getAllByRole('row')[1];
    expect(within(first).getByRole('link', { name: 'Electrical, plumbing' })).toHaveAttribute('href', '#/projects/p1?tab=board&milestone=m1');
    expect(within(first).getByRole('link', { name: 'Sri Electricals' })).toHaveAttribute('href', '#/vendors/v1');
    expect(first).toHaveTextContent('12 days');
    expect(first).toHaveTextContent('3 of 5 tasks done');
    expect(first).toHaveTextContent('In Progress');
  });

  it('shows the positive message when nothing is overdue, and each other empty group in its own words (FR-029)', async () => {
    mockDashboard({ dashboard: dashboardBody({ milestones: milestones.filter((row) => row.group !== 'OVERDUE' && row.group !== 'DUE_TODAY') }) });
    render(<Dashboard />);
    const overdue = await groupRegion();
    expect(within(overdue).getByRole('status')).toHaveTextContent('No overdue milestones');
    await userEvent.click(screen.getByRole('radio', { name: /Due today/ }));
    expect(within(await groupRegion('Due today')).getByText('No milestones due today')).toBeInTheDocument();
  });

  it('lists every open milestone under All, dated ones by target date and undated last, labelled "No target date"', async () => {
    mockDashboard();
    render(<Dashboard />);
    await groupRegion();
    await userEvent.click(screen.getByRole('radio', { name: /All/ }));
    const all = await groupRegion('All');
    expect(milestoneNames(all)).toEqual(['Electrical, plumbing', 'False ceiling', 'Site measurement sign-off', 'Modular kitchen', 'Painting', 'Handover']);
    expect(within(all).getAllByRole('row')[6]).toHaveTextContent('No target date');
  });

  it('combines the project, responsible party and status filters; a vendor matches any milestone it shares (US4-3, US4-4)', async () => {
    mockDashboard();
    render(<Dashboard />);
    await groupRegion();
    await userEvent.click(screen.getByRole('radio', { name: /All/ }));
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Responsible party' }), 'v2');
    expect(milestoneNames(await groupRegion('All'))).toEqual(['Electrical, plumbing']);
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Responsible party' }), 'FIRM_TEAM');
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Project' }), 'p1');
    expect(milestoneNames(await groupRegion('All'))).toEqual(['Site measurement sign-off']);
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Status' }), 'IN_PROGRESS');
    expect(within(await groupRegion('All')).getByText('No milestones match these filters')).toBeInTheDocument();
  });

  it('sorts by target date, project name, or the most recent task change with none last (FR-020)', async () => {
    mockDashboard();
    render(<Dashboard />);
    await groupRegion();
    const sort = screen.getByRole('combobox', { name: 'Sort' });
    expect(within(sort).getAllByRole('option').map((option) => option.textContent)).toEqual(['Target date', 'Project name', 'Most recent task change']);
    await userEvent.selectOptions(sort, 'CHANGE');
    expect(milestoneNames(await groupRegion())).toEqual(['False ceiling', 'Electrical, plumbing']);
    await userEvent.click(screen.getByRole('radio', { name: /All/ }));
    await userEvent.selectOptions(sort, 'PROJECT');
    expect(milestoneNames(await groupRegion('All')).slice(0, 2)).toEqual(['False ceiling', 'Painting']);
  });

  it('starts from Overdue, no filters and target-date sort on every visit (decision D4)', async () => {
    mockDashboard();
    const { unmount } = render(<Dashboard />);
    await groupRegion();
    await userEvent.click(screen.getByRole('radio', { name: /Upcoming/ }));
    await userEvent.selectOptions(screen.getByRole('combobox', { name: 'Sort' }), 'PROJECT');
    unmount();
    render(<Dashboard />);
    await groupRegion();
    expect(screen.getByRole('radio', { name: /Overdue/ })).toBeChecked();
    expect(screen.getByRole('combobox', { name: 'Sort' })).toHaveValue('TARGET');
  });

  it('shows no task-level date, task overdue flag or Missing update anywhere (FR-032, US4-9)', async () => {
    mockDashboard();
    render(<Dashboard />);
    await groupRegion();
    expect(screen.queryByText(/Missing update/i)).toBeNull();
    expect(screen.queryByText(/Deadline/)).toBeNull();
    expect(screen.queryByText(/items? done/)).toBeNull();
  });
});

describe('archived responsible vendors (VM-004 Edge Cases, T035)', () => {
  it('still shows an archived responsible vendor on the milestone row, marked Archived', async () => {
    const rows = milestones.map((row) => (row.id === 'm1' ? { ...row, responsible: { ...row.responsible, vendors: [{ id: 'v2', name: 'AquaFix Plumbing', archived: true }, { id: 'v1', name: 'Sri Electricals', archived: false }] } } : row));
    mockDashboard({ dashboard: dashboardBody({ milestones: rows }) });
    render(<Dashboard />);
    const first = within(await groupRegion()).getAllByRole('row')[1];
    const archived = within(first).getByRole('link', { name: 'AquaFix Plumbing' }).parentElement!;
    expect(archived).toHaveTextContent('AquaFix Plumbing Archived');
    expect(within(first).getByRole('link', { name: 'Sri Electricals' }).parentElement).not.toHaveTextContent('Archived');
  });
});

describe('projects needing attention (VM-004 US4-5, FR-022)', () => {
  it('lists each project once with health, VM-002 progress and every reason, opening the project', async () => {
    mockDashboard();
    render(<Dashboard />);
    const list = await screen.findByRole('list', { name: 'Projects needing attention' });
    const rows = within(list).getAllByRole('listitem');
    expect(rows).toHaveLength(attention.length);
    expect(within(rows[0]).getByRole('link', { name: 'Lake House' })).toHaveAttribute('href', '#/projects/p1');
    expect(rows[0]).toHaveTextContent('Past expected completion date');
    expect(rows[0]).toHaveTextContent('1 overdue milestone');
    expect(rows[0]).toHaveTextContent('19 of 38 tasks done · 50%');
    expect(rows[0]).toHaveTextContent('Delayed');
    expect(screen.getByText('2 projects')).toBeInTheDocument();
  });

  it('says when no project needs attention', async () => {
    mockDashboard({ dashboard: dashboardBody({ attention_projects: [] }) });
    render(<Dashboard />);
    expect(await screen.findByText('No projects need attention')).toBeInTheDocument();
  });
});

describe('bottom panels on the dashboard (FR-021, FR-026, FR-034)', () => {
  it('shows the three panels in order, each its own labelled scrollable region, with no Load more control', async () => {
    mockDashboard();
    render(<Dashboard />);
    const regions = await screen.findAllByRole('region', { name: /, scrollable list$/ });
    expect(regions.map((region) => region.getAttribute('aria-label'))).toEqual([
      'Recent delays and coordination issues, scrollable list',
      'Recent activity, scrollable list',
      'Recently updated projects, scrollable list',
    ]);
    expect(await within(regions[0]).findByText('Fittings delivery slipped to 9 Dec')).toBeInTheDocument();
    expect(within(regions[0]).getByText(/Lake House › Electrical, plumbing › Conduit routing \(task\) · AquaFix Plumbing, Sri Electricals/)).toBeInTheDocument();
    expect(within(regions[0]).getByRole('link', { name: 'Fittings delivery slipped to 9 Dec' })).toHaveAttribute('href', '#/projects/p1?tab=board&milestone=m1');
    expect(await within(regions[1]).findByText(/Anita Rao/)).toBeInTheDocument();
    expect(within(regions[1]).getByRole('link', { name: 'Metro Scaffolding' })).toHaveAttribute('href', '#/vendors/v9');
    const updated = await within(regions[2]).findByRole('link', { name: 'Lake House' });
    expect(updated.closest('li')).toHaveTextContent('50% · 19 of 38 tasks done');
    expect(updated.closest('li')).toHaveTextContent('Delayed');
    expect(screen.queryByRole('button', { name: /load more/i })).toBeNull();
    expect(feeds.activity.items).toHaveLength(2);
  });
});
