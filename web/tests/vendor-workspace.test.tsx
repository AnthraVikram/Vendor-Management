import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { VendorWorkspace } from '../src/pages/vendor-workspace';

// VM-004 (FR-006, FR-036; approved T024-F, T024-G; T007, T033). All names are illustrative.

function json(status: number, body: unknown) {
  return { ok: status >= 200 && status < 300, status, statusText: '', headers: { get: () => 'application/json' }, json: async () => body };
}

const history = { record: { created_at: '2026-10-24T05:00:00.000Z', created_by: { id: 'u1', name: 'Asha' }, updated_at: '2026-10-24T05:00:00.000Z', updated_by: { id: 'u1', name: 'Asha' } }, entries: [] };

const directory = [
  { id: 'v1', name: 'Sri Venkateshwara Electricals & Automation', contact_person: 'R. Suresh', phone: '98450 22110', categories: [{ id: 'c1', name: 'Electrical' }], locations: ['Bengaluru'], availability: 'AVAILABLE', archived: false, project_count: 2 },
  { id: 'v2', name: 'AquaFix Plumbing', contact_person: null, phone: '98861 40213', categories: [{ id: 'c2', name: 'Plumbing' }], locations: ['Bengaluru'], availability: 'AVAILABLE', archived: false, project_count: 5 },
];

const profile = {
  id: 'v1', name: 'Sri Venkateshwara Electricals & Automation', contact_person: 'R. Suresh', phone: '98450 22110', alternate_phone: null, email: null, address: 'Bengaluru',
  categories: [{ id: 'c1', name: 'Electrical' }], services: [], materials: [], locations: ['Bengaluru'], team_size: null, availability: 'AVAILABLE', manpower_note: null,
  gst_registered: false, gstin: null, gst_legal_name: null, archived: false, rates: [], notes: [], current_rating: null, import_run: null, project_count: 2,
  links: [
    {
      id: 'l1', project_id: 'p1', project_name: 'Lakeside villa, Whitefield', project_status: 'ACTIVE', project_archived: false, role_on_project: 'Electrical contractor', scope_of_work: 'Wiring', note: null, assignment_status: 'DELAYED',
      responsible_milestones: [
        { id: 'm1', name: 'Electrical, plumbing', target_date: '2026-11-21', status: 'IN_PROGRESS', progress: { done: 3, total: 5, percent: 60 }, overdue_days: 12 },
        { id: 'm2', name: 'Lighting and automation', target_date: null, status: 'NOT_STARTED', progress: { done: 0, total: 4, percent: 0 }, overdue_days: null },
      ],
    },
    { id: 'l2', project_id: 'p5', project_name: 'JP Nagar residence', project_status: 'ACTIVE', project_archived: false, role_on_project: null, scope_of_work: null, note: null, assignment_status: 'NO_MILESTONES', responsible_milestones: [] },
  ],
  past_links: [],
};

function mockApi() {
  const fetchMock = vi.fn(async (input: RequestInfo) => {
    const url = String(input);
    if (url.startsWith('/api/vendors?')) return json(200, directory);
    if (url === '/api/vendors/v1') return json(200, profile);
    if (url.startsWith('/api/history?')) return json(200, history);
    if (url === '/api/categories') return json(200, [{ id: 'c1', name: 'Electrical' }]);
    return json(200, []);
  });
  vi.stubGlobal('fetch', fetchMock);
  return fetchMock;
}

function screenWidth(wide: boolean) {
  vi.stubGlobal('matchMedia', (query: string) => ({ matches: wide && query === '(min-width: 1150px)', media: query, addEventListener: () => undefined, removeEventListener: () => undefined }));
}

describe('vendor workspace (VM-004-FR-036, T033)', () => {
  it('shows the directory beside the selected vendor at 1150 px and wider, each row a link that carries the selection', async () => {
    screenWidth(true);
    mockApi();
    render(<VendorWorkspace id="v1" />);
    const pane = await screen.findByRole('complementary', { name: 'Vendor directory' });
    const selected = await within(pane).findByRole('link', { name: /Sri Venkateshwara Electricals/ });
    expect(selected).toHaveAttribute('aria-current', 'page');
    expect(selected).toHaveAttribute('href', '#/vendors/v1');
    expect(within(pane).getByRole('link', { name: /AquaFix Plumbing/ })).toHaveAttribute('href', '#/vendors/v2');
    expect(within(pane).getByRole('link', { name: /AquaFix Plumbing/ })).not.toHaveAttribute('aria-current');
    // FR-036 as clarified (SET-34; approved T024-F): the pane offers search, category and Active/Archived only. Location,
    // availability and linked-project filters stay on the full directory page.
    expect(within(pane).getByRole('searchbox', { name: 'Search' })).toBeInTheDocument();
    expect(within(pane).getByRole('combobox', { name: 'Category' })).toBeInTheDocument();
    expect(within(pane).getByRole('radio', { name: /Active/ })).toBeInTheDocument();
    expect(within(pane).getByRole('radio', { name: /Archived/ })).toBeInTheDocument();
    for (const name of ['Location', 'Availability', 'Linked project']) expect(within(pane).queryByRole('textbox', { name }) ?? within(pane).queryByRole('combobox', { name })).toBeNull();
    expect(await screen.findByRole('heading', { level: 1, name: 'Sri Venkateshwara Electricals & Automation' })).toBeInTheDocument();
  });

  it('keeps the separate profile page below 1150 px', async () => {
    screenWidth(false);
    mockApi();
    render(<VendorWorkspace id="v1" />);
    expect(await screen.findByRole('heading', { level: 1, name: 'Sri Venkateshwara Electricals & Automation' })).toBeInTheDocument();
    expect(screen.queryByRole('complementary', { name: 'Vendor directory' })).toBeNull();
  });
});

describe('vendor profile projects (VM-004-FR-006, T007)', () => {
  it('shows each project as an expandable row with the assignment status and the milestones the vendor is responsible for', async () => {
    screenWidth(false);
    mockApi();
    render(<VendorWorkspace id="v1" />);
    const projects = (await screen.findByRole('heading', { name: 'Projects' })).closest('section')!;
    const lake = (await within(projects).findByRole('link', { name: 'Lakeside villa, Whitefield' })).closest('li')!.querySelector('details')!;
    expect(lake).toHaveAttribute('open');
    expect(lake.closest('li')).toHaveTextContent('Assignment status: Delayed');
    expect(lake).toHaveTextContent('Responsible for 2 milestones');
    const milestones = within(lake).getByRole('list', { name: 'Responsible milestones' });
    const first = within(milestones).getAllByRole('listitem')[0];
    expect(within(first).getByRole('link', { name: 'Electrical, plumbing' })).toHaveAttribute('href', '#/projects/p1?tab=board&milestone=m1');
    expect(first).toHaveTextContent('Overdue 12 days');
    expect(first).toHaveTextContent('Target date 21 Nov 2026');
    expect(first).toHaveTextContent('3 of 5 tasks done');
    expect(within(milestones).getAllByRole('listitem')[1]).toHaveTextContent('No target date');
    const jp = within(projects).getByRole('link', { name: 'JP Nagar residence' }).closest('li')!;
    expect(jp).toHaveTextContent('Assignment status: No milestones');
    expect(jp).toHaveTextContent('Not responsible for any milestone on this project.');
    // The row folds and unfolds (native details and summary; the keyboard toggle is checked in the browser, T034).
    await userEvent.click(lake.querySelector('summary')!);
    expect(lake).not.toHaveAttribute('open');
  });
});
