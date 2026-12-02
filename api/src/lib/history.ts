import type { HistoryAction, Prisma } from '@prisma/client';
import { stampCreate } from './audit';

// Change history (FR-027). Entries are written in the same transaction as the change they describe.

type Value = unknown;

// Lists compare ignoring order, so they are reported sorted; empty and missing values read as null.
function normalize(value: Value): Value {
  if (Array.isArray(value)) return [...value].map(String).sort();
  if (value === undefined || value === '') return null;
  return value;
}

export function diffFields(
  before: Record<string, Value>,
  after: Record<string, Value>,
  fields: string[],
): Record<string, { from: Value; to: Value }> {
  const changes: Record<string, { from: Value; to: Value }> = {};
  for (const field of fields) {
    const from = normalize(before[field]);
    const to = normalize(after[field]);
    if (JSON.stringify(from) !== JSON.stringify(to)) changes[field] = { from, to };
  }
  return changes;
}

export type HistoryTarget =
  | { vendorId: string }
  | { projectId: string }
  | { documentId: string }
  | { importRunId: string }
  | { clientAdvanceId: string }
  | { clientQuotationId: string }
  | { clientPurchaseOrderId: string }
  | { staffUserId: string }
  | { staffInvitationId: string };

// VM-001-FR-068: staff and emergency history never holds a password, code, hash, token or identity document. Checked by
// key, at any depth; free text (such as a reason) is the caller's responsibility.
const SECRET_KEY = /pass(word)?|hash|otp|code|token|secret|identity/i;

function assertNoSecrets(value: unknown): void {
  if (value === null || typeof value !== 'object') return;
  for (const [key, inner] of Object.entries(value as Record<string, unknown>)) {
    if (SECRET_KEY.test(key)) throw new Error(`History must not hold a secret (field "${key}").`);
    assertNoSecrets(inner);
  }
}

export const SYSTEM_ACTOR_NAME = 'ICON Emergency Recovery';

// Who an entry is shown as: the staff member, or the system actor for the two emergency events (X1; DEC-27, SET-20).
export function historyAuthor(entry: { createdBy: { id: string; name: string } | null; systemActor: string | null }): { id: string | null; name: string } {
  if (entry.createdBy) return entry.createdBy;
  return { id: null, name: entry.systemActor === 'ICON_EMERGENCY_RECOVERY' ? SYSTEM_ACTOR_NAME : 'Unknown' };
}

export async function recordHistory(
  tx: Prisma.TransactionClient,
  entry: {
    target: HistoryTarget;
    action: HistoryAction;
    actorId: string;
    changes?: Record<string, unknown>;
    details?: Record<string, unknown>;
  },
): Promise<void> {
  if ('staffUserId' in entry.target || 'staffInvitationId' in entry.target) {
    assertNoSecrets(entry.changes);
    assertNoSecrets(entry.details);
  }
  const { importRunId, ...rest } = entry.target as Record<string, string>;
  await tx.historyEntry.create({
    data: {
      ...rest,
      ...(importRunId ? { vendorImportRunId: importRunId } : {}),
      action: entry.action,
      changes: (entry.changes ?? {}) as Prisma.InputJsonValue,
      details: (entry.details ?? {}) as Prisma.InputJsonValue,
      ...stampCreate(entry.actorId),
    },
  });
}

// The one permitted exception to staff attribution (constitution III; DEC-27, SET-20): an emergency password reset or
// emergency contact correction, performed outside the application, recorded under the system actor with the
// authorising custodian and the reason. The database refuses the system actor on any other event.
export async function recordEmergencyHistory(
  tx: Prisma.TransactionClient,
  entry: { staffUserId: string; action: 'EMERGENCY_PASSWORD_RESET' | 'EMERGENCY_CONTACT_CORRECTION'; authorisedBy: string; reason: string },
): Promise<void> {
  await tx.historyEntry.create({
    data: {
      staffUserId: entry.staffUserId,
      action: entry.action,
      systemActor: 'ICON_EMERGENCY_RECOVERY',
      details: { authorised_by: entry.authorisedBy, reason: entry.reason },
    },
  });
}
