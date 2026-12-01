-- VM-001 T048 (approved 2026-12-02): an invitation as a history target, so invitation issuance, replacement and
-- revocation are recorded against the invitation rather than an Administrator's own account. Additive only.

-- AlterTable
ALTER TABLE "history_entries" ADD COLUMN     "staff_invitation_id" UUID;

-- CreateIndex
CREATE INDEX "history_entries_staff_invitation_id_created_at_idx" ON "history_entries"("staff_invitation_id", "created_at");

-- AddForeignKey
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_staff_invitation_id_fkey" FOREIGN KEY ("staff_invitation_id") REFERENCES "staff_invitations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- Written by hand: every history entry still has exactly one target; an invitation is now one of them. Replaces the
-- version set in 20261202120000_staff_access_verified_contacts.
ALTER TABLE "history_entries" DROP CONSTRAINT "history_entries_target_ck";
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_target_ck" CHECK (num_nonnulls("vendor_id", "project_id", "document_id", "vendor_import_run_id", "client_advance_id", "client_quotation_id", "client_purchase_order_id", "staff_user_id", "staff_invitation_id") = 1);
