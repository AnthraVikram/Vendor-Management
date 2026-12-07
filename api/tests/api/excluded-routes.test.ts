import fs from 'node:fs';
import path from 'node:path';
import { beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../src/db';
import { app, createProject, createProjectDocument, createReceipt, createUser, resetDatabase, signIn } from '../helpers';

describe('excluded procurement routes', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('does not expose quotation, purchase-order, invoice, or payment routes', async () => {
    await createUser({ email: 'admin@example.com' });
    const session = await signIn('admin@example.com');
    for (const path of ['/api/quotations', '/api/purchase-orders', '/api/invoices', '/api/payments']) {
      expect((await session.client.get(path)).status).toBe(404);
      expect((await session.client.post(path).send({})).status).toBe(404);
    }
  });
});

// VM-003 T005 (VM-003-FR-023, FR-024, SC-003): nothing in the system can permanently delete a document or a financial record.
type Layer = { route?: { path: string; methods: Record<string, boolean> }; handle?: { stack?: Layer[] } };

function routesOf(stack: Layer[]): { method: string; path: string }[] {
  return stack.flatMap((layer) =>
    layer.route
      ? Object.keys(layer.route.methods).map((method) => ({ method, path: layer.route!.path }))
      : layer.handle?.stack
        ? routesOf(layer.handle.stack)
        : [],
  );
}

function sourceFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = path.join(dir, entry.name);
    return entry.isDirectory() ? sourceFiles(full) : entry.name.endsWith('.ts') ? [full] : [];
  });
}

const PROTECTED = /document|advance|receipt|reversal|quotation|revision|approval|purchase-order|attachment|finance|file/i;
const FINANCIAL_MODELS =
  'document|clientAdvance|clientAdvanceReversal|clientQuotation|quotationRevision|quotationStatusChange|clientApproval|clientPurchaseOrder|purchaseOrderDecision|purchaseOrderCancellation|clientReceiptDecision|financialAttachment|financialAttachmentRemoval';

describe('no deletion of documents or financial records (VM-003-FR-023, FR-024, SC-003)', () => {
  beforeEach(async () => {
    await resetDatabase();
  });

  it('registers no DELETE, purge or clean-up route for documents or financial records', () => {
    const routes = routesOf((app as unknown as { _router: { stack: Layer[] } })._router.stack);
    expect(routes.length).toBeGreaterThan(50);
    expect(routes.filter((route) => route.method === 'delete' && PROTECTED.test(route.path))).toEqual([]);
    expect(routes.filter((route) => /purge|clean|delete|destroy|erase/i.test(route.path))).toEqual([]);
  });

  it('has no code that deletes a document row, a financial row or a stored file, other than undoing an upload that saved no row', () => {
    const deletes = new RegExp(`\\.(${FINANCIAL_MODELS})\\.(delete|deleteMany)\\(`);
    const offenders: string[] = [];
    for (const file of sourceFiles(path.resolve(__dirname, '../../src'))) {
      const text = fs.readFileSync(file, 'utf8');
      if (deletes.test(text)) offenders.push(`${file}: row delete`);
      const removals = text.match(/fs\.(unlink|rm|rmdir)\(|unlinkSync|rmSync/g) ?? [];
      const allowed = file.endsWith(path.join('documents', 'routes.ts')) ? 1 : 0;
      if (removals.length > allowed) offenders.push(`${file}: file removal`);
    }
    expect(offenders).toEqual([]);
  });

  it('answers DELETE on a document, an advance and a receipt with 404 and keeps each one', async () => {
    const admin = await createUser({ email: 'admin@example.com' });
    const session = await signIn('admin@example.com');
    const project = await createProject(admin.id, 'Lake House');
    const document = await createProjectDocument(admin.id, { projectId: project.id });
    const advance = await createReceipt(admin.id, { projectId: project.id, amount: '100.00', receiptType: 'ADVANCE' });
    const receipt = await createReceipt(admin.id, { projectId: project.id, amount: '200.00' });
    for (const target of [`/api/documents/${document.id}`, `/api/client-advances/${advance.id}`, `/api/client-receipts/${receipt.id}`, `/api/receipts/${receipt.id}`]) {
      expect((await session.client.delete(target)).status, target).toBe(404);
    }
    expect(await prisma.document.count()).toBe(1);
    expect(await prisma.clientAdvance.count()).toBe(2);
  });
});
