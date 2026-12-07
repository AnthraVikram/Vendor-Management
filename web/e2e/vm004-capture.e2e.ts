import { expect, test, type Page } from '@playwright/test';
import { GREETING, stubApi, vendorDetail } from './fixtures';

// VM-004 T025, T026 (FR-033 as clarified by SET-32): captures the built dashboard, vendor workspace and project Overview
// at 1150, 768 and 390 px for the side-by-side review against the approved T024 mock-ups. Runs only when CAPTURE_DIR is
// set, so ordinary runs write no files. Every value is illustrative, as on the mock-ups.
const dir = process.env.CAPTURE_DIR;
const t = (minutesAgo: number) => new Date(Date.UTC(2026, 11, 3, 6, 0) - minutesAgo * 60_000).toISOString();
const p = (id: string, name: string) => ({ id, name });
const v = (id: string, name: string) => ({ id, name, archived: false });
const lake = p('p1', 'Lakeside villa, Whitefield');
const sve = v('v1', 'Sri Venkateshwara Electricals & Automation');
const aqua = v('v2', 'AquaFix Plumbing');

const milestone = (id: string, name: string, project: { id: string; name: string }, target: string | null, group: string | null, status: string, done: number, total: number, overdue: number | null, responsible: { kind: string; vendors: typeof sve[]; label: string }) =>
  ({ id, name, target_date: target, status, progress: { done, total, percent: total ? Math.round((done / total) * 100) : 0 }, overdue_days: overdue, group, project, responsible, last_task_change_at: null });
const vendors = (...list: typeof sve[]) => ({ kind: 'VENDORS', vendors: list, label: list.map((x) => x.name).join(', ') });
const firm = { kind: 'FIRM_TEAM', vendors: [], label: 'Firm team' };

const dashboard = {
  today: '2026-12-03',
  milestones: [
    milestone('m1', 'Electrical, plumbing', lake, '2026-11-21', 'OVERDUE', 'IN_PROGRESS', 3, 5, 12, vendors(aqua, sve)),
    milestone('m2', 'False ceiling', p('p2', 'Hebbal apartment interiors'), '2026-11-24', 'OVERDUE', 'IN_PROGRESS', 1, 4, 9, firm),
    milestone('m3', 'Glass partitions, levels 3 and 4', p('p3', 'Koramangala office fit-out'), '2026-11-28', 'OVERDUE', 'IN_PROGRESS', 2, 6, 5, vendors(v('v3', 'ClearView Glass'))),
    milestone('m4', 'Kitchen layout approval and appliance schedule sign-off', p('p4', 'Jayanagar penthouse'), '2026-12-02', 'OVERDUE', 'IN_PROGRESS', 1, 2, 1, firm),
    milestone('m5', 'Site measurement sign-off', lake, '2026-12-03', 'DUE_TODAY', 'IN_PROGRESS', 0, 1, null, firm),
    milestone('m6', 'Modular kitchen', lake, '2026-12-08', 'COMING_SOON', 'IN_PROGRESS', 2, 6, null, vendors(v('v4', 'Modular Works'))),
    milestone('m7', 'Painting and finishing', p('p5', 'Domlur co-working floor'), '2026-12-20', 'UPCOMING', 'NOT_STARTED', 0, 3, null, vendors(v('v5', 'Urban Paints'))),
  ],
  attention_projects: [
    { id: 'p1', name: lake.name, health: 'DELAYED', progress: { done: 19, total: 38, percent: 50 }, overdue_count: 1, reasons: [{ type: 'PAST_EXPECTED_COMPLETION' }, { type: 'OVERDUE_MILESTONES', count: 1 }] },
    { id: 'p6', name: 'Malleshwaram heritage home', health: 'DELAYED', progress: { done: 17, total: 21, percent: 81 }, overdue_count: 0, reasons: [{ type: 'PAST_EXPECTED_COMPLETION' }] },
    { id: 'p2', name: 'Hebbal apartment interiors', health: 'ONGOING', progress: { done: 4, total: 10, percent: 40 }, overdue_count: 1, reasons: [{ type: 'OVERDUE_MILESTONES', count: 1 }] },
    { id: 'p3', name: 'Koramangala office fit-out', health: 'ONGOING', progress: { done: 3, total: 20, percent: 15 }, overdue_count: 1, reasons: [{ type: 'OVERDUE_MILESTONES', count: 1 }] },
  ],
};
const summary = { vendors: { active: 35 }, projects: { PLANNED: 4, ACTIVE: 15, ON_HOLD: 1, COMPLETED: 4 }, projects_archived: 6, client_advances: { standing_total: '57,00,000.00', received_this_month: '5,00,000.00', month: '2026-12', labels: { standing_total: 'Client advances received and not reversed, all projects', received_this_month: 'Client advances received in December 2026 and not reversed' } } };
const overview = {
  counts: { vendors_all: 38, vendors_archived: 3, projects_not_archived: 24, projects_in_progress: 14, projects_archived: 6 },
  health: { ONGOING: 17, DELAYED: 3, COMPLETED: 4 },
  progress: [['JP Nagar residence', 0, 6], ['Sarjapur row house', 1, 12], ['Frazer Town bungalow', 2, 16], ['Koramangala office fit-out', 3, 20], ['HSR duplex', 4, 18], ['Bellandur apartment', 6, 20], ['Jayanagar penthouse', 7, 20], ['Hebbal apartment interiors', 4, 10]].map(([name, done, total], i) => ({ id: `q${i}`, name, status: 'ACTIVE', health: 'ONGOING', done, total, percent: Math.round(((done as number) / (total as number)) * 100) })),
};
const texts = ['Fittings delivery slipped to 9 Dec; supplier short of 25 mm conduit', 'Plumbing stack and electrical riser clash in the utility shaft', 'Gypsum board out of stock at the Hebbal depot', 'Glass panel sizes need re-measuring after the column cladding', 'Client travelling until 8 Dec; layout sign-off on hold'];
const feeds: Record<string, (i: number) => unknown> = {
  'delays-issues': (i) => ({ kind: i % 2 ? 'COORDINATION_ISSUE' : 'DELAY', id: `d${i}`, text: texts[i % texts.length], project: lake, level: i % 3 ? 'MILESTONE' : 'PROJECT', milestone: i % 3 ? { id: 'm1', name: 'Electrical, plumbing' } : null, task: null, vendors: i % 2 ? [aqua, sve] : [], earlier_record: null, created_at: t(i * 95), created_by: { id: 'u1', name: ['Anita Rao', 'Ravi Kumar', 'Asha Menon'][i % 3] } }),
  activity: (i) => ({ id: `h${i}`, action: ['EDITED', 'LINKED', 'CREATED', 'SECTION_ASSIGNED'][i % 4], target: i % 3 ? { kind: 'project', ...lake } : { kind: 'vendor', id: 'v4', name: 'Modular Works' }, changes: {}, details: {}, created_at: t(i * 140), created_by: { id: 'u1', name: ['Anita Rao', 'Ravi Kumar', 'Prakash Shetty'][i % 3] } }),
  'recently-updated': (i) => ({ id: `r${i}`, name: [lake.name, 'Hebbal apartment interiors', 'Prestige Lakeside Habitat — Clubhouse and Amenities Block', 'HSR duplex', 'Yelahanka farmhouse'][i % 5], status: 'ACTIVE', updated_at: t(i * 47), progress: { done: 19 - i, total: 38, percent: Math.round(((19 - i) / 38) * 100) }, health: i % 4 ? 'ONGOING' : 'DELAYED' }),
};
const project = {
  id: 'p1', name: lake.name, status: 'ACTIVE', archived: false, client_name: 'Mr and Mrs Rao', site_location: 'Whitefield, Bengaluru', description: 'Four-bedroom lakeside villa, about 4,200 sq ft over two floors: full interiors, modular kitchen, electrical and plumbing upgrade, landscaped garden.',
  start_date: '2026-06-01', expected_completion_date: '2026-11-30', health: 'DELAYED', progress: { done: 19, total: 38, percent: 50 }, overdue_count: 1, completed_on: null,
  upcoming: [
    { id: 'm1', name: 'Electrical, plumbing', target_date: '2026-11-21', status: 'IN_PROGRESS', progress: { done: 3, total: 5, percent: 60 }, overdue_days: 12, responsible_kind: 'VENDORS', vendors: [sve, aqua] },
    { id: 'm6', name: 'Modular kitchen', target_date: '2026-12-15', status: 'IN_PROGRESS', progress: { done: 2, total: 6, percent: 33 }, overdue_days: null, responsible_kind: 'VENDORS', vendors: [v('v4', 'Modular Works')] },
    { id: 'm8', name: 'Lighting and automation', target_date: '2027-01-10', status: 'NOT_STARTED', progress: { done: 0, total: 4, percent: 0 }, overdue_days: null, responsible_kind: 'VENDORS', vendors: [sve] },
    { id: 'm9', name: 'Landscaping and handover clean-up', target_date: '2027-02-12', status: 'NOT_STARTED', progress: { done: 0, total: 4, percent: 0 }, overdue_days: null, responsible_kind: 'FIRM_TEAM', vendors: [] },
  ],
  links: [], past_links: [], schedules: [], sections: [], removed_sections: [], sections_version: 'v1',
};
const vendorProfile = {
  ...vendorDetail, id: 'v1', name: sve.name, project_count: 2,
  links: [
    { id: 'l1', project_id: 'p1', project_name: lake.name, project_status: 'ACTIVE', project_archived: false, role_on_project: 'Electrical contractor', scope_of_work: 'Wiring, DB panels and fittings', note: null, assignment_status: 'DELAYED', sections: [],
      responsible_milestones: [project.upcoming[0], project.upcoming[2]].map(({ id, name, target_date, status, progress, overdue_days }) => ({ id, name, target_date, status, progress, overdue_days })) },
    { id: 'l2', project_id: 'p7', project_name: 'JP Nagar residence', project_status: 'ACTIVE', project_archived: false, role_on_project: 'Electrical contractor', scope_of_work: null, note: null, assignment_status: 'NO_MILESTONES', sections: [], responsible_milestones: [] },
  ],
};
const directory = [sve, aqua, v('v3', 'ClearView Glass'), v('v4', 'Modular Works'), v('v5', 'Urban Paints'), v('v6', 'Zen Landscapes')].map((x, i) => ({ ...x, contact_person: null, phone: `9845${i}22110`, locations: ['Bengaluru'], availability: 'AVAILABLE', categories: [{ id: `c${i}`, name: ['Electrical', 'Plumbing', 'Glass', 'Carpentry', 'Painting', 'Landscaping'][i] }], project_count: i + 1 }));

async function stub(page: Page) {
  await stubApi(page);
  const fixed: Record<string, unknown> = { '/api/dashboard': dashboard, '/api/dashboard/summary': summary, '/api/dashboard/overview': overview, '/api/projects/p1': project, '/api/vendors/v1': vendorProfile, '/api/vendors': directory };
  await page.route('**/api/**', (route) => {
    const url = new URL(route.request().url());
    const feed = url.pathname.match(/^\/api\/dashboard\/feeds\/(.+)$/);
    if (feed) {
      const start = Number(url.searchParams.get('cursor') ?? '0');
      const end = Math.min(start + 10, 24);
      return route.fulfill({ json: { items: Array.from({ length: end - start }, (_, k) => feeds[feed[1]](start + k)), next_cursor: end < 24 ? String(end) : null } });
    }
    return url.pathname in fixed ? route.fulfill({ json: fixed[url.pathname] }) : route.fallback();
  });
}

const SHOTS = [
  { name: 'dashboard', hash: '/dashboard', ready: GREETING },
  { name: 'vendor-workspace', hash: '/vendors/v1', ready: sve.name },
  { name: 'project-overview', hash: '/projects/p1?tab=overview', ready: lake.name },
];

test.describe('VM-004 capture for the side-by-side review (T025, T026)', () => {
  test.skip(!dir, 'set CAPTURE_DIR to capture');
  for (const [width, height] of [[1150, 900], [768, 1024], [390, 844]] as const) {
    for (const shot of SHOTS) {
      test(`${shot.name} at ${width} px`, async ({ page }) => {
        await page.setViewportSize({ width, height });
        await stub(page);
        await page.goto(`/#${shot.hash}`);
        await expect(page.getByRole('heading', { level: 1, name: shot.ready })).toBeVisible();
        await page.waitForTimeout(500);
        await page.screenshot({ path: `${dir}/vm004-${shot.name}-${width}.png`, fullPage: true });
      });
    }
  }
});
