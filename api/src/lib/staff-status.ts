import type { InvitationStatus } from '@prisma/client';

// VM-001-FR-036 and section 15.1 (AUD-15.7): the statuses and marks Administrators see. Statuses and marks are worked
// out on read; only the stored invitation status and the account columns are kept.

export type AccountMark = 'AWAITING_VERIFICATION' | 'REQUIRES_CONTACT_CORRECTION' | 'PASSWORD_CHANGE_REQUIRED';

type ContactState = { emailVerifiedAt: Date | null; phoneVerifiedAt: Date | null };

export function hasVerifiedContact(account: ContactState): boolean {
  return account.emailVerifiedAt !== null || account.phoneVerifiedAt !== null;
}

export function accountMarks(account: ContactState & { contactReviewRequired: boolean; mustChangePassword: boolean }): AccountMark[] {
  const marks: AccountMark[] = [];
  if (!hasVerifiedContact(account)) marks.push('AWAITING_VERIFICATION');
  if (account.contactReviewRequired) marks.push('REQUIRES_CONTACT_CORRECTION');
  if (account.mustChangePassword) marks.push('PASSWORD_CHANGE_REQUIRED');
  return marks;
}

// A pending invitation past its 7 days shows as Expired (FR-003, FR-036).
export function invitationStatus(invitation: { status: InvitationStatus; expiresAt: Date }, now = new Date()): InvitationStatus {
  return invitation.status === 'PENDING' && invitation.expiresAt.getTime() <= now.getTime() ? 'EXPIRED' : invitation.status;
}
