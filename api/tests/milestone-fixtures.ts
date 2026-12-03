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
