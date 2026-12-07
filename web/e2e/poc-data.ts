import type { Page } from '@playwright/test';

// VM-005 T035: fictional stand-in data that copies the content of the POC screenshots in docs/images/, so each page can
// be placed beside its screenshot. Only fields the approved specifications have are used. No server or database.
const asha = { id: 'u1', name: 'Asha Admin' };
const t = '2026-11-28T06:30:00.000Z';
const cat = (id: string, name: string) => ({ id, name });

const vendors = [
  { id: 'v1', name: 'Sri Tiles', contact_person: 'Ramesh S', phone: '98450 22110', archived: false, locations: ['Bengaluru'], availability: 'AVAILABLE', categories: [cat('c1', 'Tiling')], project_count: 3 },
  { id: 'v2', name: 'Modular Works', contact_person: 'Prakash N', phone: '99001 22334', archived: false, locations: ['Bengaluru'], availability: 'LIMITED', categories: [cat('c2', 'Modular kitchen')], project_count: 2 },
  { id: 'v3', name: 'Sri Electricals', contact_person: 'Manju S', phone: '97411 77889', archived: false, locations: ['Bengaluru'], availability: 'AVAILABLE', categories: [cat('c3', 'Electrical')], project_count: 2 },
  { id: 'v4', name: 'AquaFix Plumbing', contact_person: null, phone: '98860 44556', archived: false, locations: ['Mysuru'], availability: 'UNAVAILABLE', categories: [cat('c4', 'Plumbing')], project_count: 1 },
];

const projects = [
  { id: 'p1', name: 'Lakeside villa, Whitefield', client_name: 'Arvind Menon', site_location: 'Whitefield, Bengaluru', status: 'ACTIVE', archived: false, start_date: '2026-07-01', expected_completion_date: '2026-12-20', vendor_count: 3, progress: { done: 14, total: 22 }, health: 'DELAYED', overdue_count: 1, next_deadline: '2026-12-04' },
  { id: 'p2', name: 'Northstar office, ORR', client_name: 'Northstar Tech', site_location: 'ORR, Bengaluru', status: 'ACTIVE', archived: false, start_date: '2026-09-15', expected_completion_date: '2027-01-15', vendor_count: 2, progress: { done: 6, total: 18 }, health: 'ONGOING', overdue_count: 0, next_deadline: '2026-12-09' },
  { id: 'p3', name: 'Café Mosaic interiors', client_name: 'Mosaic Foods', site_location: 'Indiranagar, Bengaluru', status: 'ACTIVE', archived: false, start_date: '2026-10-01', expected_completion_date: '2027-02-28', vendor_count: 2, progress: { done: 3, total: 14 }, health: 'ONGOING', overdue_count: 0, next_deadline: '2026-12-12' },
  { id: 'p4', name: 'Rao residence', client_name: 'Kiran Rao', site_location: 'Mysuru', status: 'COMPLETED', archived: false, start_date: '2026-03-01', expected_completion_date: '2026-11-30', vendor_count: 2, progress: { done: 12, total: 12 }, health: 'COMPLETED', overdue_count: 0, next_deadline: null },
  { id: 'p5', name: 'Greenfield clinic fit-out', client_name: 'Dr. Shetty', site_location: 'Pune', status: 'PLANNED', archived: false, start_date: '2027-01-05', expected_completion_date: '2027-03-31', vendor_count: 0, progress: { done: 0, total: 0 }, health: null, overdue_count: 0, next_deadline: null },
];

const link = (id: string, v: (typeof vendors)[number], status: string, role: string) => ({
  id, vendor_id: v.id, vendor_name: v.name, vendor_phone: v.phone, vendor_contact_person: v.contact_person, vendor_categories: v.categories,
  vendor_archived: false, role_on_project: role, scope_of_work: null, note: null, assignment_status: status,
});
const project = {
  ...projects[0], description: 'Four-bedroom villa interiors', completed_on: null,
  // VM-004 (FR-018): the next open milestones with their VM-002 figures.
  upcoming: [
    { id: 'm1', name: 'Electrical, plumbing', target_date: '2026-12-04', status: 'IN_PROGRESS', progress: { done: 3, total: 5, percent: 60 }, overdue_days: null, responsible_kind: 'VENDORS', vendors: [] },
    { id: 'm2', name: 'Modular kitchen install', target_date: '2026-12-15', status: 'NOT_STARTED', progress: { done: 0, total: 6, percent: 0 }, overdue_days: null, responsible_kind: 'VENDORS', vendors: [] },
  ],
  links: [link('l1', vendors[0], 'IN_PROGRESS', 'Tiling and stone'), link('l2', vendors[1], 'NOT_STARTED', 'Modular kitchen'), link('l3', vendors[2], 'DELAYED', 'Electrical')],
  past_links: [], schedules: [], sections: [], removed_sections: [], sections_version: 'v1',
};

// VM-002 T037: the content of the approved mock-ups A to G (SET-29, SET-30), for the side-by-side review.
const ravi = { id: 'u4', name: 'Ravi K' };
const ref = (id: string, name: string) => ({ id, name, archived: false });
const bTask = (id: string, name: string, status: string, milestoneId: string | null, vendors: ReturnType<typeof ref>[] = []) => ({
  id, name, status, project_id: 'p1', milestone_id: milestoneId, description: null, archived: false,
  responsible: milestoneId ? { kind: vendors.length > 0 ? 'VENDORS' : 'FIRM_TEAM', vendors } : { kind: 'FIRM_TEAM', vendors: [] }, created_at: t, updated_at: t,
});
const bMilestone = (input: Record<string, unknown>) => ({
  project_id: 'p1', description: null, target_date: null, status: 'NOT_STARTED', overdue_days: null, responsible_kind: 'NONE', vendors: [], progress: { done: 0, total: 0, percent: 0 },
  archived: false, legacy_timeline_item_id: null, tasks: [], created_at: t, created_by: asha, updated_at: t, updated_by: asha, ...input,
});
const buildRight = [ref('v9', 'BuildRight')];
const electricalVendors = [ref('v3', 'Sri Electricals'), ref('v4', 'AquaFix Plumbing')];
const kitchenVendors = [ref('v2', 'Modular Works')];
const board = {
  project: { id: 'p1', name: project.name, status: 'ACTIVE', archived: false, expected_completion_date: '2026-12-20' },
  today: '2026-12-02',
  progress: { done: 10, total: 20, percent: 50 },
  summary: { milestones_total: 5, milestones_completed: 1, overdue_milestones: 1, tasks_total: 20, tasks_done: 10 },
  milestones: [
    bMilestone({ id: 'm1', name: 'Civil works', target_date: '2026-09-30', status: 'COMPLETED', responsible_kind: 'VENDORS', vendors: buildRight, progress: { done: 6, total: 6, percent: 100 },
      tasks: ['Site survey', 'Demolition and debris removal', 'Masonry', 'Plastering', 'Flooring base', 'Waterproofing'].map((name, index) => bTask(`c${index}`, name, 'DONE', 'm1', buildRight)) }),
    bMilestone({ id: 'm2', name: 'Electrical, plumbing', target_date: '2026-11-20', status: 'IN_PROGRESS', overdue_days: 12, responsible_kind: 'VENDORS', vendors: electricalVendors, progress: { done: 3, total: 5, percent: 60 },
      tasks: [
        bTask('e1', 'Fix bathroom fittings', 'NOT_STARTED', 'm2', electricalVendors), bTask('e2', 'Concealed wiring, first floor', 'IN_PROGRESS', 'm2', electricalVendors),
        bTask('e3', 'Ground floor wiring', 'DONE', 'm2', electricalVendors), bTask('e4', 'Plumbing lines', 'DONE', 'm2', electricalVendors), bTask('e5', 'Pressure test', 'DONE', 'm2', electricalVendors),
      ] }),
    bMilestone({ id: 'm3', name: 'Modular kitchen', target_date: '2026-12-15', responsible_kind: 'VENDORS', vendors: kitchenVendors, progress: { done: 0, total: 4, percent: 0 },
      tasks: ['Kitchen measurements', 'Cabinet manufacture', 'Countertop template', 'Install cabinets'].map((name, index) => bTask(`k${index}`, name, 'NOT_STARTED', 'm3', kitchenVendors)) }),
    bMilestone({ id: 'm4', name: 'Painting and finishing', target_date: '2027-01-10', responsible_kind: 'FIRM_TEAM', progress: { done: 0, total: 3, percent: 0 },
      tasks: ['Wall putty', 'Primer coat', 'Final coat'].map((name, index) => bTask(`p${index}`, name, 'NOT_STARTED', 'm4')) }),
    bMilestone({ id: 'm5', name: 'Handover' }),
  ],
  archived_milestones: [bMilestone({ id: 'm6', name: 'Site office setup', target_date: '2026-07-15', status: 'COMPLETED', archived: true, responsible_kind: 'FIRM_TEAM' })],
  standalone_tasks: [bTask('s1', 'Arrange site cleaning', 'NOT_STARTED', null), bTask('s2', 'Confirm utility access', 'DONE', null)],
  archived_tasks: [],
  recent_changes: [{ id: 'rc1', task: { id: 'e2', name: 'Concealed wiring, first floor' }, old_status: 'NOT_STARTED', new_status: 'IN_PROGRESS', created_at: t, created_by: ravi }],
  delays: [{ id: 'dl1', project_id: 'p1', reason: 'Conduit delivery late', level: 'MILESTONE', task: null, milestone: { id: 'm2', name: 'Electrical, plumbing' }, earlier_record: null, created_at: t, created_by: { id: 'u2', name: 'Anita Rao' } }],
  coordination_issues: [],
};
const earlier = (id: string, type: string, name: string, deadline: string, responsible: string, status: string, updated: string | null, note: string | null, converted: unknown) => ({
  id, project_id: 'p1', item_type: type, name, description: null, planned_date: null, deadline, responsible: { kind: 'VENDOR', vendor: null, label: responsible },
  status, last_update_on: updated, done_on: status === 'DONE' ? updated : null, archived: false, flags: [], latest_note: note, after_project_completion: false, converted_to: converted,
});
const asTask = (taskId: string, task: string, milestoneId: string, milestone: string) => ({ kind: 'TASK', task: { id: taskId, name: task }, milestone: { id: milestoneId, name: milestone } });
const timeline = {
  project: { id: 'p1', name: project.name, archived: false }, read_only: true, delays: [], coordination_issues: [], archived_items: [],
  items: [
    earlier('i1', 'ACTIVITY', 'Demolition and debris removal', '2026-07-20', 'BuildRight', 'DONE', '2026-07-19', null, asTask('c1', 'Demolition and debris removal', 'm1', 'Civil works')),
    earlier('i2', 'MILESTONE', 'Civil work complete', '2026-09-30', 'BuildRight', 'DONE', '2026-09-28', null, { kind: 'MILESTONE', task: null, milestone: { id: 'm1', name: 'Civil works' } }),
    earlier('i3', 'ACTIVITY', 'Ground floor wiring', '2026-10-15', 'Sri Electricals', 'DONE', '2026-10-14', null, asTask('e3', 'Ground floor wiring', 'm2', 'Electrical, plumbing')),
    earlier('i4', 'ACTIVITY', 'Concealed wiring, first floor', '2026-11-18', 'Sri Electricals', 'IN_PROGRESS', '2026-11-17', 'Waiting for conduit', asTask('e2', 'Concealed wiring, first floor', 'm2', 'Electrical, plumbing')),
    earlier('i5', 'ACTIVITY', 'Plumbing lines', '2026-11-20', 'AquaFix Plumbing', 'DONE', '2026-11-21', null, asTask('e4', 'Plumbing lines', 'm2', 'Electrical, plumbing')),
    earlier('i6', 'ACTIVITY', 'Kitchen measurements', '2026-11-25', 'Modular Works', 'NOT_STARTED', null, null, asTask('k0', 'Kitchen measurements', 'm3', 'Modular kitchen')),
  ],
};

const receipt = (id: string, amount: string, state: string, on: string) => ({
  id, receipt_type: 'STAGE_PAYMENT', amount, received_on: on, payment_method: 'BANK_TRANSFER', reference: null, note: null, state, entry_status: state,
  recorded_under: 'FEATURE_006', counted: state === 'VERIFIED', link: null, decision: null, reversal: null, attachments: [], created_at: t,
  created_by: { id: 'u3', name: 'Anil Accountant' },
});
const finance = {
  project: { id: 'p1', name: project.name, client_name: 'Arvind Menon', archived: false },
  quotation: {
    id: 'q1', reference: 'Q-000014', title: 'Villa interiors', created_at: t, created_by: asha, newest_revision_number: 2,
    revisions: [{ id: 'r2', number: 2, amount: '8500000.00', previous_amount: '8200000.00', quotation_date: '2026-07-10', validity_date: null, submitted_at: t, reason: 'Added study', note: null, status: 'APPROVED', newest: true, status_changes: [], attachments: [], created_at: t, created_by: asha }],
  },
  approvals: [], purchase_orders: [], current_po: null, current_po_text: null,
  receipts: [receipt('c1', '5200000.00', 'VERIFIED', '2026-07-15'), receipt('c2', '500000.00', 'SUBMITTED', '2026-11-20')],
  summary: { approved_amount: '8500000.00', approved_revision_number: 2, verified_receipts: '5200000.00', outstanding: '3300000.00', overpaid: null, basis_text: 'Approved quotation revision 2', not_available_reason: null, counted_receipt_ids: ['c1'] },
  pending_verification: [],
};

const documents = [
  { id: 'd1', title: 'Kitchen layout, revision C', document_type: 'DRAWING', note: 'Approved by the client on 12 Nov', original_filename: 'kitchen-layout-c.pdf', media_type: 'application/pdf', byte_size: 482000, archived: false, created_at: t, created_by: { id: 'u4', name: 'Ravi K' } },
  { id: 'd2', title: 'Client agreement', document_type: 'AGREEMENT', note: null, original_filename: 'agreement.pdf', media_type: 'application/pdf', byte_size: 1210000, archived: false, created_at: t, created_by: asha },
  { id: 'd3', title: 'Site photo, electrical', document_type: 'PHOTO', note: 'First floor conduits', original_filename: 'electrical.jpg', media_type: 'image/jpeg', byte_size: 2300000, archived: false, created_at: t, created_by: { id: 'u4', name: 'Ravi K' } },
];

const staff = {
  accounts: [
    { id: 'u1', name: 'Asha Admin', email: 'asha@icon.example', email_verified: true, phone: '+919845012345', phone_verified: true, role: 'ADMINISTRATOR', revoked: false, status: 'ACTIVE', marks: [], has_picture: false },
    { id: 'u2', name: 'Anita Rao', email: 'anita@icon.example', email_verified: true, phone: null, phone_verified: false, role: 'OFFICE_TEAM', revoked: false, status: 'ACTIVE', marks: [], has_picture: false },
    { id: 'u3', name: 'Prakash N', email: null, email_verified: false, phone: '+919900122334', phone_verified: true, role: 'ACCOUNTANT', revoked: false, status: 'ACTIVE', marks: [], has_picture: false },
    { id: 'u4', name: 'Ravi K', email: 'ravi@icon.example', email_verified: false, phone: null, phone_verified: false, role: 'OFFICE_TEAM', revoked: false, status: 'ACTIVE', marks: ['AWAITING_VERIFICATION'], has_picture: false },
  ],
  invitations: [{ id: 'i1', contact_kind: 'MOBILE', contact_value: '+919741177889', role: 'OFFICE_TEAM', status: 'PENDING', expires_at: '2026-12-09T05:00:00.000Z', invited_by: asha }],
  needs_attention: [],
};

const progressOf = (p: (typeof projects)[number]) => ({ id: p.id, name: p.name, status: p.status, health: p.health, done: p.progress.done, total: p.progress.total, percent: Math.round((p.progress.done / p.progress.total) * 100) });
const routes: Record<string, unknown> = {
  '/api/dashboard': { today: '2026-12-02', milestones: [], attention_projects: [{ id: 'p1', name: project.name, health: 'DELAYED', progress: { done: 14, total: 22, percent: 64 }, overdue_count: 1, reasons: [{ type: 'OVERDUE_MILESTONES', count: 1 }] }] },
  '/api/dashboard/summary': { vendors: { active: 4 }, projects: { PLANNED: 1, ACTIVE: 3, ON_HOLD: 0, COMPLETED: 1 }, projects_archived: 0, client_advances: { standing_total: '57,00,000.00', received_this_month: '5,00,000.00', month: '2026-12', labels: { standing_total: 'Client advances received', received_this_month: 'Received this month' } } },
  '/api/dashboard/overview': {
    counts: { vendors_all: 4, vendors_archived: 0, projects_not_archived: 5, projects_in_progress: 3, projects_archived: 0 },
    health: { ONGOING: 3, DELAYED: 1, COMPLETED: 1 },
    progress: projects.filter((p) => p.progress.total).map(progressOf),
  },
  '/api/dashboard/feeds/delays-issues': { items: [], next_cursor: null },
  '/api/dashboard/feeds/recently-updated': { items: [{ id: 'p1', name: project.name, status: 'ACTIVE', updated_at: t, progress: { done: 14, total: 22, percent: 64 }, health: 'DELAYED' }, { id: 'p3', name: 'Café Mosaic interiors', status: 'ACTIVE', updated_at: t, progress: { done: 2, total: 10, percent: 20 }, health: 'ONGOING' }], next_cursor: null },
  '/api/dashboard/feeds/activity': { items: [{ id: 'h1', action: 'CREATED', target: { kind: 'vendor', id: 'v4', name: 'AquaFix Plumbing' }, changes: {}, details: {}, created_at: t, created_by: asha }], next_cursor: null },
  '/api/vendors': vendors,
  '/api/vendors/v1': {
    ...vendors[0], alternate_phone: null, email: 'ramesh@sritiles.example', address: 'Hosur Road, Bengaluru', services: ['Floor tiling', 'Wall tiling'], materials: ['Vitrified tiles', 'Granite'],
    team_size: 12, manpower_note: null, gst_registered: true, gstin: '29ABCDE1234F1Z5', gst_legal_name: 'Sri Tiles', rates: [{ label: 'Laying', amount: '85', unit: 'sq ft' }], notes: [], current_rating: { score: 4 }, import_run: null,
    links: [{ id: 'l1', project_id: 'p1', project_name: project.name, project_status: 'ACTIVE', project_archived: false, role_on_project: 'Tiling and stone', scope_of_work: 'Floors and bathrooms', note: null, assignment_status: 'IN_PROGRESS' }],
    past_links: [],
  },
  '/api/projects': projects,
  '/api/projects/p1': project,
  '/api/projects/p1/timeline': timeline,
  '/api/projects/p1/board': board,
  '/api/projects/p1/client-finance': finance,
  '/api/projects/p1/documents': documents,
  '/api/staff': staff,
  '/api/history': { record: { created_at: t, created_by: asha, updated_at: t, updated_by: asha }, entries: [] },
  '/api/search': { vendors: [], projects: [] },
};

export async function stubPocApi(page: Page, signedIn = true) {
  await page.route('**/api/**', (route) => {
    const path = new URL(route.request().url()).pathname;
    if (path === '/api/auth/me') {
      return signedIn
        ? route.fulfill({ json: { id: 'u1', name: 'Asha Admin', email: 'asha@icon.example', role: 'ADMINISTRATOR', created_at: '2026-10-01T05:00:00.000Z', mode: 'ACTIVE', contacts: { email: 'asha@icon.example', email_verified: true, phone: '+919845012345', phone_verified: true }, picture_url: null } })
        : route.fulfill({ status: 401, json: { message: 'Sign in required.' } });
    }
    return route.fulfill({ json: path in routes ? routes[path] : [] });
  });
}

// Each POC screenshot and the page that must match it (VM-005 spec, Page coverage).
export const POC_PAGES: { shot: string; name: string; hash: string; ready: string | RegExp; signedIn?: boolean; focus?: string; click?: string }[] = [
  { shot: '122618', name: 'sign-in', hash: '/vendors', ready: 'Sign in', signedIn: false },
  { shot: '122654', name: 'staff', hash: '/staff', ready: 'Staff' },
  { shot: '122724', name: 'dashboard', hash: '/dashboard', ready: /^Good (morning|afternoon|evening), Asha$/ },
  { shot: '122809', name: 'projects', hash: '/projects', ready: 'Projects' },
  { shot: '122900', name: 'add-project', hash: '/projects?add=1', ready: 'Projects', focus: '#add-project-form' },
  { shot: '123028', name: 'project', hash: '/projects/p1', ready: 'Lakeside villa, Whitefield' },
  { shot: '123103', name: 'client-finance', hash: '/projects/p1?tab=finance', ready: 'Lakeside villa, Whitefield' },
  { shot: '123224', name: 'documents', hash: '/projects/p1?tab=documents', ready: 'Lakeside villa, Whitefield' },
  // No screenshot: compared with the approved mock-up boards (T026) instead.
  { shot: 'board2', name: 'vendor-detail', hash: '/vendors/v1', ready: 'Sri Tiles' },
  { shot: 'board3', name: 'profile', hash: '/profile', ready: 'Profile' },
  // VM-002 T037: compared with the approved VM-002 mock-ups (T035, SET-29, SET-30). At 390 px, opening the card's tasks
  // scrolls its column into view, as mock-up G shows.
  { shot: 'vm002-E', name: 'board-tasks-open', hash: '/projects/p1', ready: 'Lakeside villa, Whitefield', click: '5 tasks' },
  { shot: 'vm002-G', name: 'board-in-progress', hash: '/projects/p1', ready: 'Lakeside villa, Whitefield', click: '5 tasks', focus: '.column-in-progress' },
  { shot: 'vm002-A', name: 'list-and-timeline', hash: '/projects/p1?tab=board&view=list', ready: 'Lakeside villa, Whitefield' },
  { shot: 'vm002-B', name: 'earlier-records-open', hash: '/projects/p1?tab=board&view=list', ready: 'Lakeside villa, Whitefield', click: 'Earlier timeline records (6)', focus: '.earlier-records' },
];
