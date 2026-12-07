import { expect, type Page } from '@playwright/test';

// VM-005 T002: every /api call the pages make is answered here, in the browser. No server, no database.

type Role = 'ADMINISTRATOR' | 'OFFICE_TEAM' | 'ACCOUNTANT';
const asha = { id: 'u1', name: 'Asha Admin' };
const stamp = '2026-11-10T05:00:00.000Z';
const history = { record: { created_at: stamp, created_by: asha, updated_at: stamp, updated_by: asha }, entries: [] };

const vendorRow = {
  id: 'v1', name: 'Sharma Interiors with a deliberately long business name for wrapping', contact_person: 'Ravi Sharma', phone: '98765 43210',
  archived: false, locations: ['Pune'], availability: 'AVAILABLE', categories: [{ id: 'c1', name: 'Carpentry' }], project_count: 2,
};
export const vendorDetail = {
  ...vendorRow, alternate_phone: null, email: 'ravi@example.com', address: 'Pune', services: ['Wardrobes'], materials: ['Plywood'], team_size: 6,
  manpower_note: null, gst_registered: false, gstin: null, gst_legal_name: null, rates: [], notes: [], current_rating: null, import_run: null,
  links: [{ id: 'l1', project_id: 'p1', project_name: 'Lake House', project_status: 'ACTIVE', project_archived: false, role_on_project: 'Lead carpenter', scope_of_work: 'Wardrobes', note: null, assignment_status: 'IN_PROGRESS' }],
  past_links: [],
};
const projectRow = {
  id: 'p1', name: 'Lake House', client_name: 'Mehta Family', site_location: 'Pune', status: 'ACTIVE', archived: false, start_date: '2026-11-01',
  expected_completion_date: '2026-12-20', vendor_count: 1, progress: { done: 3, total: 8 }, health: 'DELAYED', overdue_count: 2, next_deadline: '2026-12-01',
};
const projectDetail = {
  ...projectRow, description: 'Lakeside home', completed_on: null, upcoming: [],
  links: [{ id: 'l1', vendor_id: 'v1', vendor_name: 'Sharma Interiors', vendor_phone: '98765 43210', vendor_contact_person: 'Ravi Sharma', vendor_categories: [{ id: 'c1', name: 'Carpentry' }], vendor_archived: false, role_on_project: 'Lead carpenter', scope_of_work: 'Wardrobes', note: null, assignment_status: 'IN_PROGRESS' }],
  past_links: [], schedules: [], sections: [], removed_sections: [], sections_version: 'v1',
};
// VM-002: a board like the approved mock-ups (A to G): a column of each derived status, an overdue milestone with two
// vendors, an empty undated one, a standalone task, and earlier timeline records.
const vendorRef = (id: string, name: string) => ({ id, name, archived: false });
const boardTask = (id: string, name: string, status: string, milestoneId: string | null, vendors: { id: string; name: string; archived: boolean }[] = []) => ({
  id, name, status, project_id: 'p1', milestone_id: milestoneId, description: null, archived: false,
  responsible: milestoneId ? { kind: 'VENDORS', vendors } : { kind: 'FIRM_TEAM', vendors: [] },
  created_at: stamp, updated_at: stamp,
});
const boardMilestone = (input: Record<string, unknown>) => ({
  project_id: 'p1', description: null, target_date: null, status: 'NOT_STARTED', overdue_days: null, responsible_kind: 'NONE', vendors: [],
  progress: { done: 0, total: 0, percent: 0 }, archived: false, legacy_timeline_item_id: null, tasks: [], created_at: stamp, created_by: asha, updated_at: stamp, updated_by: asha,
  ...input,
});
const electrical = [vendorRef('v1', 'Sri Electricals'), vendorRef('v2', 'AquaFix Plumbing')];
export const projectBoard = {
  project: { id: 'p1', name: 'Lake House', status: 'ACTIVE', archived: false, expected_completion_date: '2026-12-20' },
  today: '2026-12-02',
  progress: { done: 4, total: 9, percent: 44 },
  summary: { milestones_total: 4, milestones_completed: 1, overdue_milestones: 1, tasks_total: 9, tasks_done: 4 },
  milestones: [
    boardMilestone({ id: 'm1', name: 'Civil works', target_date: '2026-09-30', status: 'COMPLETED', responsible_kind: 'VENDORS', vendors: [vendorRef('v3', 'BuildRight')], progress: { done: 2, total: 2, percent: 100 },
      tasks: [boardTask('t1', 'Demolition and debris removal', 'DONE', 'm1'), boardTask('t2', 'Wall plastering', 'DONE', 'm1')] }),
    boardMilestone({ id: 'm2', name: 'Electrical, plumbing', target_date: '2026-11-20', status: 'IN_PROGRESS', overdue_days: 12, responsible_kind: 'VENDORS', vendors: electrical, progress: { done: 1, total: 3, percent: 33 },
      tasks: [boardTask('t3', 'Fix bathroom fittings', 'NOT_STARTED', 'm2', electrical), boardTask('t4', 'Concealed wiring, first floor', 'IN_PROGRESS', 'm2', electrical), boardTask('t5', 'Ground floor wiring', 'DONE', 'm2', electrical)] }),
    boardMilestone({ id: 'm3', name: 'Modular kitchen', target_date: '2026-12-15', responsible_kind: 'VENDORS', vendors: [vendorRef('v4', 'Modular Works')], progress: { done: 0, total: 2, percent: 0 },
      tasks: [boardTask('t6', 'Kitchen measurements', 'NOT_STARTED', 'm3'), boardTask('t7', 'Cabinet fitting', 'NOT_STARTED', 'm3')] }),
    boardMilestone({ id: 'm4', name: 'Handover', responsible_kind: 'NONE' }),
  ],
  archived_milestones: [boardMilestone({ id: 'm5', name: 'Site office setup', target_date: '2026-07-15', status: 'COMPLETED', archived: true, responsible_kind: 'FIRM_TEAM' })],
  standalone_tasks: [boardTask('s1', 'Arrange site cleaning', 'NOT_STARTED', null), boardTask('s2', 'Confirm utility access', 'DONE', null)],
  archived_tasks: [],
  recent_changes: [{ id: 'c1', task: { id: 't4', name: 'Concealed wiring, first floor' }, old_status: 'NOT_STARTED', new_status: 'IN_PROGRESS', created_at: stamp, created_by: asha }],
  delays: [],
  coordination_issues: [],
};
const earlierRecords = [
  { id: 'i1', project_id: 'p1', item_type: 'ACTIVITY', name: 'Concealed wiring, first floor', description: null, planned_date: null, deadline: '2026-11-18', responsible: { kind: 'VENDOR', vendor: { id: 'v1', name: 'Sri Electricals', archived: false }, label: 'Sri Electricals' },
    status: 'IN_PROGRESS', last_update_on: '2026-11-17', done_on: null, archived: false, flags: [], latest_note: 'Waiting for conduit', after_project_completion: false,
    converted_to: { kind: 'TASK', task: { id: 't4', name: 'Concealed wiring, first floor' }, milestone: { id: 'm2', name: 'Electrical, plumbing' } } },
  { id: 'i2', project_id: 'p1', item_type: 'MILESTONE', name: 'Civil work complete', description: null, planned_date: null, deadline: '2026-09-30', responsible: { kind: 'VENDOR', vendor: { id: 'v3', name: 'BuildRight', archived: false }, label: 'BuildRight' },
    status: 'DONE', last_update_on: '2026-09-28', done_on: '2026-09-28', archived: false, flags: [], latest_note: null, after_project_completion: false,
    converted_to: { kind: 'MILESTONE', task: null, milestone: { id: 'm1', name: 'Civil works' } } },
];
const timeline = { project: { id: 'p1', name: 'Lake House', archived: false }, read_only: true, items: earlierRecords, archived_items: [], delays: [], coordination_issues: [] };
const finance = {
  project: { id: 'p1', name: 'Lake House', client_name: 'Mehta Family', archived: false }, quotation: null, approvals: [], purchase_orders: [], current_po: null, current_po_text: null,
  receipts: [], summary: { approved_amount: null, approved_revision_number: null, verified_receipts: '0.00', outstanding: null, overpaid: null, basis_text: null, not_available_reason: 'Not available: no approved amount', counted_receipt_ids: [] },
  pending_verification: [],
};
const staff = {
  accounts: [
    { id: 'u1', name: 'Asha Admin', email: 'admin@example.com', email_verified: true, phone: null, phone_verified: false, role: 'ADMINISTRATOR', revoked: false, status: 'ACTIVE', marks: [], has_picture: false },
    { id: 'u2', name: 'Omar Office', email: 'office@example.com', email_verified: false, phone: null, phone_verified: false, role: 'OFFICE_TEAM', revoked: false, status: 'ACTIVE', marks: ['AWAITING_VERIFICATION'], has_picture: false },
  ],
  invitations: [
    { id: 'i1', contact_kind: 'EMAIL', contact_value: 'nina@example.com', role: 'OFFICE_TEAM', status: 'PENDING', expires_at: '2026-12-09T05:00:00.000Z', invited_by: asha },
    { id: 'i2', contact_kind: 'EMAIL', contact_value: 'old@example.com', role: 'ACCOUNTANT', status: 'REPLACED', expires_at: '2026-11-20T05:00:00.000Z', invited_by: null },
  ],
  needs_attention: [],
};
// VM-004: the dashboard reads milestones; its bottom panels page through the feeds (FR-034).
const dashboard = { today: '2026-11-10', milestones: [], attention_projects: [] };
const summary = { vendors: { active: 2 }, projects: { PLANNED: 1, ACTIVE: 3, ON_HOLD: 1, COMPLETED: 2 }, projects_archived: 1 };
const overview = {
  counts: { vendors_all: 3, vendors_archived: 1, projects_not_archived: 7, projects_in_progress: 2, projects_archived: 1 },
  health: { ONGOING: 6, DELAYED: 0, COMPLETED: 1 },
  progress: [{ id: 'p1', name: 'Lake House', status: 'ACTIVE', health: 'ONGOING', done: 3, total: 8, percent: 38 }],
};
const noFeed = { items: [], next_cursor: null };

function answer(path: string, role: Role, signedIn: boolean): [number, unknown] {
  if (path === '/api/auth/me') {
    if (!signedIn) return [401, { message: 'Sign in required.' }];
    return [200, { id: 'u1', name: 'Asha Admin', email: 'admin@example.com', role, created_at: '2026-10-01T05:00:00.000Z', mode: 'ACTIVE', contacts: { email: 'admin@example.com', email_verified: true, phone: '+919876543210', phone_verified: true }, picture_url: null }];
  }
  const routes: Record<string, unknown> = {
    '/api/dashboard': dashboard,
    '/api/dashboard/summary': summary,
    '/api/dashboard/overview': overview,
    '/api/dashboard/feeds/delays-issues': noFeed,
    '/api/dashboard/feeds/activity': noFeed,
    '/api/dashboard/feeds/recently-updated': { items: [{ id: 'p1', name: 'Lake House', status: 'ACTIVE', updated_at: stamp, progress: { done: 3, total: 8, percent: 38 }, health: 'ONGOING' }], next_cursor: null },
    '/api/vendors': [vendorRow],
    '/api/vendors/v1': vendorDetail,
    '/api/projects': [projectRow],
    '/api/projects/p1': projectDetail,
    '/api/projects/p1/timeline': timeline,
    '/api/projects/p1/board': projectBoard,
    '/api/projects/p1/client-finance': finance,
    '/api/projects/p1/documents': [],
    '/api/vendors/v1/documents': [],
    '/api/staff': staff,
    '/api/history': history,
    '/api/search': { vendors: [], projects: [] },
  };
  return path in routes ? [200, routes[path]] : [200, []];
}

export async function stubApi(page: Page, { role = 'ADMINISTRATOR' as Role, signedIn = true } = {}) {
  await page.route('**/api/**', async (route) => {
    const [status, body] = answer(new URL(route.request().url()).pathname, role, signedIn);
    await route.fulfill({ status, contentType: 'application/json', body: JSON.stringify(body) });
  });
}

// Every page reachable today (SC-004), and what shows once it has loaded.
// The dashboard's heading is a greeting by the time of day (screenshot 122724).
export const GREETING = /^Good (morning|afternoon|evening), Asha$/;

export const SIGNED_IN_PAGES: { name: string; hash: string; ready: string | RegExp }[] = [
  { name: 'dashboard', hash: '/dashboard', ready: GREETING },
  { name: 'client advances', hash: '/client-advances', ready: 'Client advances received and not reversed, all projects' },
  { name: 'vendors', hash: '/vendors', ready: 'Vendors' },
  { name: 'vendor detail', hash: '/vendors/v1', ready: 'Sharma Interiors with a deliberately long business name for wrapping' },
  { name: 'vendor import', hash: '/vendors/import', ready: 'Import vendors' },
  { name: 'import history', hash: '/vendor-imports', ready: 'Import history' },
  { name: 'projects', hash: '/projects', ready: 'Projects' },
  // VM-002-FR-018: the project opens on the Board; the List and timeline view replaces the Timeline tab (SET-28, SET-29).
  { name: 'project board', hash: '/projects/p1', ready: 'Lake House' },
  { name: 'project list and timeline', hash: '/projects/p1?tab=board&view=list', ready: 'Lake House' },
  { name: 'project overview', hash: '/projects/p1?tab=overview', ready: 'Lake House' },
  { name: 'project sections', hash: '/projects/p1?tab=sections', ready: 'Lake House' },
  { name: 'project vendors', hash: '/projects/p1?tab=vendors', ready: 'Lake House' },
  { name: 'project schedules', hash: '/projects/p1?tab=schedules', ready: 'Lake House' },
  { name: 'project client finance', hash: '/projects/p1?tab=finance', ready: 'Lake House' },
  { name: 'project documents', hash: '/projects/p1?tab=documents', ready: 'Lake House' },
  { name: 'project history', hash: '/projects/p1?tab=history', ready: 'Lake House' },
  { name: 'staff', hash: '/staff', ready: 'Staff' },
  { name: 'profile', hash: '/profile', ready: 'Profile' },
];

export const SIGNED_OUT_PAGES: { name: string; hash: string; ready: string }[] = [
  { name: 'sign-in', hash: '/vendors', ready: 'Sign in' },
  { name: 'forgot password', hash: '/forgot-password', ready: 'Forgot your password?' },
  { name: 'accept invitation', hash: '/accept-invitation', ready: 'Accept your invitation' },
];

export const WIDTHS = [375, 390, 768, 1280];

export async function openPage(page: Page, hash: string, ready: string | RegExp) {
  await page.goto(`/#${hash}`);
  await expect(page.getByRole('heading', { level: 1, name: ready })).toBeVisible();
}

export async function expectNoSidewaysScroll(page: Page) {
  const { scroll, client } = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, client: document.documentElement.clientWidth }));
  expect(scroll, 'page scrolls sideways').toBeLessThanOrEqual(client);
}
