import type { StaffRole } from '@prisma/client';
import { createCategory, createProject, createUser, createVendor, linkVendor, signIn } from './helpers';

// VM-002 test fixtures: a signed-in staff member, an active project and a vendor linked to it. API calls go through the
// routes, so every rule and history entry is exercised the way staff reach it.
export async function vm002Setup(role: StaffRole = 'ADMINISTRATOR') {
  const admin = await createUser({ email: 'admin@example.com', name: 'Asha Admin' });
  const staff = role === 'ADMINISTRATOR' ? admin : await createUser({ email: `${role.toLowerCase()}@example.com`, name: `${role} person`, role, actorId: admin.id });
  const { client } = await signIn(staff.email!);
  const category = await createCategory(admin.id, 'Electrical');
  const vendor = await createVendor(admin.id, { name: 'Sri Electricals', phone: '9000000401', categoryId: category.id });
  const other = await createVendor(admin.id, { name: 'AquaFix Plumbing', phone: '9000000402', categoryId: category.id });
  const project = await createProject(admin.id, 'Lakeside villa');
  await linkVendor(admin.id, vendor.id, project.id);
  await linkVendor(admin.id, other.id, project.id);
  return { admin, staff, client, category, vendor, other, project };
}

type Client = Awaited<ReturnType<typeof vm002Setup>>['client'];

export async function addMilestone(client: Client, projectId: string, body: Record<string, unknown> = {}) {
  const response = await client.post(`/api/projects/${projectId}/milestones`).send({ name: 'Electrical, plumbing', ...body });
  if (response.status !== 201) throw new Error(`milestone not created: ${response.status} ${JSON.stringify(response.body)}`);
  return response.body as { id: string; name: string; status: string };
}

export async function addTask(client: Client, projectId: string, body: Record<string, unknown> = {}) {
  const response = await client.post(`/api/projects/${projectId}/tasks`).send({ name: 'Concealed wiring', ...body });
  if (response.status !== 201) throw new Error(`task not created: ${response.status} ${JSON.stringify(response.body)}`);
  return response.body as { id: string; name: string; status: string; milestone_id: string | null };
}

export function move(client: Client, taskId: string, status: 'NOT_STARTED' | 'IN_PROGRESS' | 'DONE') {
  return client.post(`/api/tasks/${taskId}/status`).send({ status });
}

// VM-004: a milestone with its responsibility, target date and tasks in the given statuses, made through the routes.
export type TaskState = 'NOT_STARTED' | 'IN_PROGRESS' | 'DONE';
type AnyClient = { post: Client['post']; put: Client['put'] };
let vm004Count = 0;
export async function milestoneWith(
  client: AnyClient,
  projectId: string,
  opts: { name?: string; target?: string | null; kind?: 'VENDORS' | 'FIRM_TEAM' | 'NONE'; vendors?: string[]; tasks?: TaskState[]; archived?: boolean } = {},
) {
  vm004Count += 1;
  const name = opts.name ?? `Milestone ${vm004Count}`;
  const created = await client.post(`/api/projects/${projectId}/milestones`).send({ name, target_date: opts.target ?? null });
  if (created.status !== 201) throw new Error(`milestone not created: ${created.status} ${JSON.stringify(created.body)}`);
  const kind = opts.kind ?? (opts.vendors?.length ? 'VENDORS' : 'NONE');
  if (kind !== 'NONE') {
    const set = await client.put(`/api/milestones/${created.body.id}/responsibility`).send({ kind, vendor_ids: opts.vendors ?? [] });
    if (set.status !== 200) throw new Error(`responsibility not set: ${set.status} ${JSON.stringify(set.body)}`);
  }
  for (const [index, state] of (opts.tasks ?? []).entries()) {
    const task = await client.post(`/api/projects/${projectId}/tasks`).send({ name: `${name} task ${index + 1}`, milestone_id: created.body.id });
    if (task.status !== 201) throw new Error(`task not created: ${task.status}`);
    if (state !== 'NOT_STARTED') {
      const moved = await client.post(`/api/tasks/${task.body.id}/status`).send({ status: state });
      if (moved.status !== 200) throw new Error(`task not moved: ${moved.status}`);
    }
  }
  if (opts.archived) {
    const archived = await client.post(`/api/milestones/${created.body.id}/archive`);
    if (archived.status !== 200) throw new Error(`milestone not archived: ${archived.status}`);
  }
  return created.body as { id: string; name: string };
}

export async function standaloneTask(client: AnyClient, projectId: string, state: TaskState = 'NOT_STARTED', name = 'Standalone task') {
  const task = await client.post(`/api/projects/${projectId}/tasks`).send({ name });
  if (task.status !== 201) throw new Error(`task not created: ${task.status}`);
  if (state !== 'NOT_STARTED') await client.post(`/api/tasks/${task.body.id}/status`).send({ status: state });
  return task.body as { id: string };
}
