import { randomUUID } from 'node:crypto';
import { beforeAll, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import { DEFAULT_SECTIONS } from '../../src/lib/blueprint';
import { addDays, toDateColumn, todayInIndia } from '../../src/lib/india-date';
import { createUser, resetDatabase, signIn } from '../helpers';

// Feature 005 T044 (NFR-001, SC-007): with 200 vendors, 50 projects and 20 sections per project on the test database,
// each read a page needs answers in under 500 ms, leaving room within the 2-second page budget. Each request is made
// once to warm up, then timed 5 times; every timed run must be under the budget, not just the average.

const BUDGET_MS = 500;
const RUNS = 5;
const VENDORS = 200;
const PROJECTS = 50;
const SECTIONS_PER_PROJECT = 20;
const LINKS_PER_PROJECT = 6;
const ITEMS_PER_PROJECT = 8;

type Agent = Awaited<ReturnType<typeof signIn>>['client'];
let client: Agent;
let busiestProjectId = '';

beforeAll(async () => {
  await resetDatabase();
  const admin = await createUser({ email: 'admin@example.com', name: 'Asha Admin' });
  client = (await signIn('admin@example.com')).client;
  const stamp = { createdById: admin.id, updatedById: admin.id };
  const today = todayInIndia();

  const vendorIds = Array.from({ length: VENDORS }, () => randomUUID());
  await prisma.vendor.createMany({
    data: vendorIds.map((id, index) => ({
      id, name: `Vendor ${String(index).padStart(3, '0')}`, phone: `97${String(index).padStart(8, '0')}`, gstRegistered: false,
      archived: index % 20 === 0, ...stamp,
    })),
  });

  const projectIds = Array.from({ length: PROJECTS }, () => randomUUID());
  busiestProjectId = projectIds[0];
  await prisma.project.createMany({
    data: projectIds.map((id, index) => ({
      id, name: `Project ${String(index).padStart(2, '0')}`, status: index % 5 === 4 ? 'COMPLETED' : 'ACTIVE', clientName: `Client ${index}`,
      startDate: toDateColumn(addDays(today, -60)), expectedCompletionDate: toDateColumn(addDays(today, 30 + index)), archived: index % 10 === 9, ...stamp,
    })),
  });

  // The 15 blueprint sections plus 5 added ones, so every project has 20.
  const sectionNames = [...DEFAULT_SECTIONS, 'Lighting', 'Joinery', 'Flooring', 'Plumbing', 'Landscaping'];
  const sections = projectIds.flatMap((projectId) => sectionNames.map((name, position) => ({ id: randomUUID(), projectId, name, position, ...stamp })));
  await prisma.projectSection.createMany({ data: sections });

  // Each project has 6 vendors; each vendor works in 3 of its sections (so sections hold several vendors).
  const links = projectIds.flatMap((projectId, projectIndex) =>
    Array.from({ length: LINKS_PER_PROJECT }, (_, slot) => ({ projectId, vendorId: vendorIds[(projectIndex * LINKS_PER_PROJECT + slot) % VENDORS], ...stamp })));
  await prisma.vendorProjectLink.createMany({ data: links });
  await prisma.sectionAssignment.createMany({
    data: links.flatMap((link, index) => {
      const projectSections = sections.filter((section) => section.projectId === link.projectId);
      return [0, 1, 2].map((offset) => ({ sectionId: projectSections[(index + offset * 7) % SECTIONS_PER_PROJECT].id, vendorId: link.vendorId, roleInSection: 'Work', ...stamp }));
    }),
  });

  // Timeline items spread across overdue, due soon and later, half with a progress update.
  const items = projectIds.flatMap((projectId, projectIndex) =>
    Array.from({ length: ITEMS_PER_PROJECT }, (_, slot) => ({
      id: randomUUID(), projectId, name: `Item ${slot}`, itemType: 'ACTIVITY' as const, deadline: toDateColumn(addDays(today, slot * 5 - 10)),
      responsibleKind: 'VENDOR' as const, responsibleVendorId: links[projectIndex * LINKS_PER_PROJECT + (slot % LINKS_PER_PROJECT)].vendorId, ...stamp,
    })));
  await prisma.timelineItem.createMany({ data: items });
  await prisma.timelineProgressUpdate.createMany({
    data: items.filter((_, index) => index % 2 === 0).map((item, index) => ({ timelineItemId: item.id, status: index % 3 === 0 ? 'DONE' as const : 'IN_PROGRESS' as const, ...stamp })),
  });
}, 300_000);

async function timings(url: string): Promise<number[]> {
  const warm = await client.get(url);
  expect(warm.status, url).toBe(200);
  const runs: number[] = [];
  for (let run = 0; run < RUNS; run += 1) {
    const started = performance.now();
    const response = await client.get(url);
    runs.push(Math.round(performance.now() - started));
    expect(response.status, url).toBe(200);
  }
  return runs;
}

describe('response times with realistic volume (NFR-001, SC-007)', () => {
  it('has the volume the budget is defined for', async () => {
    expect(await prisma.vendor.count()).toBe(VENDORS);
    expect(await prisma.project.count()).toBe(PROJECTS);
    expect(await prisma.projectSection.count({ where: { projectId: busiestProjectId } })).toBe(SECTIONS_PER_PROJECT);
    expect(await prisma.projectSection.count()).toBe(PROJECTS * SECTIONS_PER_PROJECT);
  });

  it.each([
    ['Vendors list', '/api/vendors?view=active&limit=50'],
    ['Projects list', '/api/projects?view=active&limit=50'],
    ['Project detail', () => `/api/projects/${busiestProjectId}`],
    ['Dashboard summary', '/api/dashboard/summary'],
    ['Dashboard overview', '/api/dashboard/overview'],
    ['Dashboard lists', '/api/dashboard'],
    ['Search', '/api/search?q=ven'],
  ] as const)('%s answers in under 500 ms', async (name, url) => {
    const runs = await timings(typeof url === 'function' ? url() : url);
    console.log(`T044 ${name}: ${runs.join(', ')} ms (max ${Math.max(...runs)} ms)`);
    for (const ms of runs) expect(ms, `${name} took ${ms} ms`).toBeLessThan(BUDGET_MS);
  });
});

// Feature 006 (T067, NFR-001 as corrected 2026-11-18): every project has one client quotation of 200 revisions,
// 10 purchase orders and 200 receipts. The Client finance request must leave room within the 2-second page budget.
const CLIENT_FINANCE_BUDGET_MS = 1000;
const REVISIONS = 200;
const POS = 10;
const RECEIPTS = 200;

describe('client finance at NFR-001 volume', () => {
  beforeAll(async () => {
    const admin = await prisma.staffUser.findFirstOrThrow();
    const stamp = { createdById: admin.id, updatedById: admin.id };
    const day = toDateColumn(addDays(todayInIndia(), -1));
    const projects = await prisma.project.findMany({ select: { id: true } });
    for (const [index, project] of projects.entries()) {
      const quotationId = randomUUID();
      await prisma.clientQuotation.create({ data: { id: quotationId, projectId: project.id, reference: `Q-P${String(index).padStart(5, '0')}`, title: 'Works', ...stamp } });
      const revisions = Array.from({ length: REVISIONS }, (_, n) => ({
        id: randomUUID(), clientQuotationId: quotationId, number: n + 1, amount: `${1000000 + n}.00`, quotationDate: day, reason: n === 0 ? null : 'Revised', ...stamp,
      }));
      await prisma.quotationRevision.createMany({ data: revisions });
      const last = revisions[REVISIONS - 1];
      await prisma.quotationStatusChange.createMany({
        data: [
          ...revisions.slice(0, -1).map((r) => ({ quotationRevisionId: r.id, fromStatus: 'DRAFT' as const, toStatus: 'WITHDRAWN' as const, reason: 'Superseded', ...stamp })),
          { quotationRevisionId: last.id, fromStatus: 'DRAFT' as const, toStatus: 'SUBMITTED' as const, ...stamp },
          { quotationRevisionId: last.id, fromStatus: 'SUBMITTED' as const, toStatus: 'UNDER_REVIEW' as const, ...stamp },
          { quotationRevisionId: last.id, fromStatus: 'UNDER_REVIEW' as const, toStatus: 'APPROVED' as const, ...stamp },
        ],
      });
      const approvalId = randomUUID();
      await prisma.clientApproval.create({ data: { id: approvalId, quotationRevisionId: last.id, amount: last.amount, ...stamp } });
      const pos = Array.from({ length: POS }, (_, n) => ({
        id: randomUUID(), projectId: project.id, clientApprovalId: approvalId, poNumber: `PO/${index}/${n}`, poDate: day, amount: last.amount, entryStatus: 'VERIFIED_ON_ENTRY' as const, ...stamp,
      }));
      await prisma.clientPurchaseOrder.createMany({ data: pos });
      await prisma.purchaseOrderCancellation.createMany({ data: pos.slice(0, -1).map((po) => ({ clientPurchaseOrderId: po.id, reason: 'Replaced', ...stamp })) });
      await prisma.clientAdvance.createMany({
        data: Array.from({ length: RECEIPTS }, (_, n) => ({
          projectId: project.id, amount: '1000.00', receivedOn: day, receiptType: n % 4 === 0 ? ('ADVANCE' as const) : ('STAGE_PAYMENT' as const),
          entryStatus: n % 5 === 0 ? ('SUBMITTED' as const) : ('VERIFIED_ON_ENTRY' as const), ...stamp,
        })),
      });
    }
  }, 600_000);

  it('has the volume NFR-001 names', async () => {
    expect(await prisma.clientQuotation.count()).toBe(PROJECTS);
    expect(await prisma.quotationRevision.count({ where: { clientQuotation: { projectId: busiestProjectId } } })).toBe(REVISIONS);
    expect(await prisma.clientPurchaseOrder.count({ where: { projectId: busiestProjectId } })).toBe(POS);
    expect(await prisma.clientAdvance.count({ where: { projectId: busiestProjectId } })).toBe(RECEIPTS);
  });

  it('answers the Client finance request in under 1 second, and with the project page request under 2 seconds', async () => {
    const finance = await timings(`/api/projects/${busiestProjectId}/client-finance`);
    const page = await timings(`/api/projects/${busiestProjectId}`);
    console.log(`T067 Client finance: ${finance.join(', ')} ms; project detail: ${page.join(', ')} ms`);
    for (const ms of finance) expect(ms, `Client finance took ${ms} ms`).toBeLessThan(CLIENT_FINANCE_BUDGET_MS);
    for (let run = 0; run < RUNS; run += 1) expect(finance[run] + page[run]).toBeLessThan(2000);
  }, 120_000);
});

// VM-001 T038 (FR-059, SC-010; verification.md note G2): the directory first page at 1,000 vendors and 200 projects.
// FR-059 sets the decision line at 2 seconds: above it, paging moves into the database (SET-10). The assertion here is
// deliberately looser, so slower CI hardware does not fail it; the measured times are printed and recorded.
describe('directory first page at 1,000 vendors and 200 projects (VM-001 FR-059)', () => {
  const CI_LIMIT_MS = 4000;
  let agent: Agent;

  beforeAll(async () => {
    await resetDatabase();
    const admin = await createUser({ email: 'admin@example.com', name: 'Asha Admin' });
    agent = (await signIn('admin@example.com')).client;
    const stamp = { createdById: admin.id, updatedById: admin.id };
    const today = todayInIndia();
    const vendorIds = Array.from({ length: 1000 }, () => randomUUID());
    await prisma.vendor.createMany({
      data: vendorIds.map((id, index) => ({ id, name: `Vendor ${String(index).padStart(4, '0')}`, phone: `96${String(index).padStart(8, '0')}`, gstRegistered: false, archived: index % 25 === 0, ...stamp })),
    });
    const projectIds = Array.from({ length: 200 }, () => randomUUID());
    await prisma.project.createMany({
      data: projectIds.map((id, index) => ({ id, name: `Project ${String(index).padStart(3, '0')}`, status: 'ACTIVE' as const, clientName: `Client ${index}`, expectedCompletionDate: toDateColumn(addDays(today, 30 + (index % 60))), ...stamp })),
    });
    await prisma.vendorProjectLink.createMany({ data: projectIds.flatMap((projectId, p) => [0, 1, 2, 3].map((slot) => ({ projectId, vendorId: vendorIds[(p * 4 + slot) % 1000], ...stamp }))) });
    await prisma.timelineItem.createMany({
      data: projectIds.flatMap((projectId) =>
        Array.from({ length: 8 }, (_, slot) => ({ id: randomUUID(), projectId, name: `Item ${slot}`, itemType: 'ACTIVITY' as const, deadline: toDateColumn(addDays(today, slot * 5 - 10)), responsibleKind: 'NONE' as const, ...stamp })),
      ),
    });
  }, 300000);

  it.each(['/api/vendors', '/api/projects'])('answers %s for the first page of 50', async (path) => {
    await agent.get(path).query({ limit: 50 });
    const times: number[] = [];
    for (let run = 0; run < 5; run += 1) {
      const start = performance.now();
      const response = await agent.get(path).query({ limit: 50 });
      times.push(performance.now() - start);
      expect(response.status).toBe(200);
      expect(response.body).toHaveLength(50);
    }
    const sorted = [...times].sort((a, b) => a - b);
    console.info(`FR-059 measurement ${path}: median ${sorted[2].toFixed(0)} ms, slowest ${sorted[4].toFixed(0)} ms (decision line 2000 ms)`);
    expect(sorted[4]).toBeLessThan(CI_LIMIT_MS);
  }, 120000);
});

// VM-002 T032 (research R-05, a technical recommendation, not an approved requirement): one project board with 50
// milestones and 500 tasks, with status history, loads within 2 seconds. Measured times are printed and recorded.
describe('project board at 50 milestones and 500 tasks (VM-002 R-05)', () => {
  const BOARD_BUDGET_MS = 2000;
  let agent: Agent;
  let projectId = '';

  beforeAll(async () => {
    await resetDatabase();
    const admin = await createUser({ email: 'admin@example.com', name: 'Asha Admin' });
    agent = (await signIn('admin@example.com')).client;
    const stamp = { createdById: admin.id, updatedById: admin.id };
    const today = todayInIndia();
    projectId = randomUUID();
    await prisma.project.create({ data: { id: projectId, name: 'Large villa', status: 'ACTIVE', ...stamp } });
    const vendorIds = Array.from({ length: 10 }, () => randomUUID());
    await prisma.vendor.createMany({ data: vendorIds.map((id, index) => ({ id, name: `Vendor ${index}`, phone: `95${String(index).padStart(8, '0')}`, gstRegistered: false, ...stamp })) });
    await prisma.vendorProjectLink.createMany({ data: vendorIds.map((vendorId) => ({ projectId, vendorId, ...stamp })) });
    const milestoneIds = Array.from({ length: 50 }, () => randomUUID());
    await prisma.milestone.createMany({
      data: milestoneIds.map((id, index) => ({ id, projectId, name: `Milestone ${index}`, targetDate: index % 5 === 0 ? null : toDateColumn(addDays(today, index - 20)), responsibleKind: 'VENDORS' as const, archived: index === 49, ...stamp })),
    });
    await prisma.milestoneVendor.createMany({ data: milestoneIds.flatMap((milestoneId, index) => [0, 1].map((slot) => ({ milestoneId, vendorId: vendorIds[(index + slot) % 10], ...stamp }))) });
    const statuses = ['NOT_STARTED', 'IN_PROGRESS', 'DONE'] as const;
    const taskIds = Array.from({ length: 500 }, () => randomUUID());
    await prisma.task.createMany({
      data: taskIds.map((id, index) => ({ id, projectId, milestoneId: index % 25 === 0 ? null : milestoneIds[index % 50], name: `Task ${index}`, status: statuses[index % 3], archived: index % 40 === 0, ...stamp })),
    });
    await prisma.taskStatusChange.createMany({
      data: taskIds.flatMap((taskId, index) => (index % 3 === 0 ? [] : [{ taskId, oldStatus: 'NOT_STARTED' as const, newStatus: statuses[index % 3], source: 'STAFF' as const, ...stamp }])),
    });
  }, 300000);

  it('has the volume the recommendation names', async () => {
    expect(await prisma.milestone.count({ where: { projectId } })).toBe(50);
    expect(await prisma.task.count({ where: { projectId } })).toBe(500);
  });

  it('loads the board within 2 seconds', async () => {
    await agent.get(`/api/projects/${projectId}/board`);
    const times: number[] = [];
    for (let run = 0; run < 5; run += 1) {
      const start = performance.now();
      const response = await agent.get(`/api/projects/${projectId}/board`);
      times.push(performance.now() - start);
      expect(response.status).toBe(200);
      expect(response.body.milestones).toHaveLength(49);
    }
    const sorted = [...times].sort((a, b) => a - b);
    console.info(`VM-002 R-05 board: median ${sorted[2].toFixed(0)} ms, slowest ${sorted[4].toFixed(0)} ms (recommendation 2000 ms)`);
    expect(sorted[4]).toBeLessThan(BOARD_BUDGET_MS);
  }, 120000);
});

// VM-004 T022 (plan, Performance; technical recommendation): the dashboard at 200 active projects with VM-002
// milestones and tasks. The dashboard and overview answer within the 2-second page budget; each bottom-panel feed page
// (FR-034) within 500 ms, including a later page reached by cursor.
describe('VM-004 dashboard at 200 active projects (T022)', () => {
  const ACTIVE_PROJECTS = 200;
  const MILESTONES_PER_PROJECT = 10;
  const TASKS_PER_MILESTONE = 3;
  const PAGE_BUDGET_MS = 2000;
  const FEED_BUDGET_MS = 500;

  beforeAll(async () => {
    await resetDatabase();
    const admin = await createUser({ email: 'admin@example.com', name: 'Asha Admin' });
    client = (await signIn('admin@example.com')).client;
    const stamp = { createdById: admin.id, updatedById: admin.id };
    const today = todayInIndia();
    const vendorIds = Array.from({ length: 300 }, () => randomUUID());
    await prisma.vendor.createMany({ data: vendorIds.map((id, index) => ({ id, name: `Vendor ${index}`, phone: `96${String(index).padStart(8, '0')}`, gstRegistered: false, ...stamp })) });
    const projectIds = Array.from({ length: ACTIVE_PROJECTS }, () => randomUUID());
    await prisma.project.createMany({
      data: projectIds.map((id, index) => ({ id, name: `Project ${String(index).padStart(3, '0')}`, status: 'ACTIVE' as const, expectedCompletionDate: toDateColumn(addDays(today, (index % 40) - 10)), ...stamp })),
    });
    const links = projectIds.flatMap((projectId, index) => [0, 1, 2].map((slot) => ({ projectId, vendorId: vendorIds[(index * 3 + slot) % vendorIds.length], ...stamp })));
    await prisma.vendorProjectLink.createMany({ data: links });
    const milestones = projectIds.flatMap((projectId, projectIndex) =>
      Array.from({ length: MILESTONES_PER_PROJECT }, (_, slot) => ({
        id: randomUUID(), projectId, name: `Milestone ${slot}`, targetDate: slot === 9 ? null : toDateColumn(addDays(today, slot * 6 - 12)),
        responsibleKind: slot % 4 === 0 ? ('FIRM_TEAM' as const) : ('VENDORS' as const), vendorId: links[projectIndex * 3 + (slot % 3)].vendorId,
      })));
    await prisma.milestone.createMany({ data: milestones.map(({ vendorId: _vendor, ...row }) => ({ ...row, ...stamp })) });
    await prisma.milestoneVendor.createMany({ data: milestones.filter((row) => row.responsibleKind === 'VENDORS').map((row) => ({ milestoneId: row.id, vendorId: row.vendorId, ...stamp })) });
    const tasks = milestones.flatMap((milestone, index) =>
      Array.from({ length: TASKS_PER_MILESTONE }, (_, slot) => ({ id: randomUUID(), projectId: milestone.projectId, milestoneId: milestone.id, name: `Task ${slot}`, status: (['DONE', 'IN_PROGRESS', 'NOT_STARTED'] as const)[(index + slot) % 3], ...stamp })));
    await prisma.task.createMany({ data: tasks });
    await prisma.taskStatusChange.createMany({ data: tasks.filter((task) => task.status !== 'NOT_STARTED').map((task) => ({ taskId: task.id, oldStatus: 'NOT_STARTED' as const, newStatus: task.status, source: 'STAFF' as const, ...stamp })) });
    await prisma.delay.createMany({ data: milestones.filter((_, index) => index % 5 === 0).map((row, index) => ({ projectId: row.projectId, milestoneId: row.id, reason: `Delay ${index}`, createdAt: new Date(Date.now() - index * 60_000), ...stamp })) });
    await prisma.coordinationIssue.createMany({ data: milestones.filter((_, index) => index % 5 === 1).map((row, index) => ({ projectId: row.projectId, milestoneId: row.id, description: `Issue ${index}`, createdAt: new Date(Date.now() - index * 60_000 - 30_000), ...stamp })) });
    await prisma.historyEntry.createMany({ data: projectIds.flatMap((projectId, index) => Array.from({ length: 10 }, (_, slot) => ({ projectId, action: 'EDITED' as const, createdAt: new Date(Date.now() - (index * 10 + slot) * 1000), ...stamp }))) });
  }, 300_000);

  it('has the volume the recommendation names', async () => {
    expect(await prisma.project.count({ where: { archived: false } })).toBe(ACTIVE_PROJECTS);
    expect(await prisma.task.count()).toBe(ACTIVE_PROJECTS * MILESTONES_PER_PROJECT * TASKS_PER_MILESTONE);
  });

  it.each([
    ['Dashboard milestones and attention', '/api/dashboard', PAGE_BUDGET_MS],
    ['Dashboard overview', '/api/dashboard/overview', PAGE_BUDGET_MS],
    ['Delays and issues feed, first page', '/api/dashboard/feeds/delays-issues', FEED_BUDGET_MS],
    ['Activity feed, first page', '/api/dashboard/feeds/activity', FEED_BUDGET_MS],
    ['Recently updated feed, first page', '/api/dashboard/feeds/recently-updated', FEED_BUDGET_MS],
  ] as const)('%s answers within budget', async (name, url, budget) => {
    const runs = await timings(url);
    console.log(`VM-004 T022 ${name}: ${runs.join(', ')} ms (max ${Math.max(...runs)} ms)`);
    for (const ms of runs) expect(ms, `${name} took ${ms} ms`).toBeLessThan(budget);
  });

  it('answers a later feed page, reached by cursor, within 500 ms', async () => {
    for (const feed of ['delays-issues', 'activity', 'recently-updated']) {
      let cursor = (await client.get(`/api/dashboard/feeds/${feed}`)).body.next_cursor as string;
      cursor = (await client.get(`/api/dashboard/feeds/${feed}`).query({ cursor })).body.next_cursor as string;
      const runs = await timings(`/api/dashboard/feeds/${feed}?cursor=${encodeURIComponent(cursor)}`);
      console.log(`VM-004 T022 ${feed} third page: ${runs.join(', ')} ms`);
      for (const ms of runs) expect(ms, `${feed} page took ${ms} ms`).toBeLessThan(FEED_BUDGET_MS);
    }
  });
});
