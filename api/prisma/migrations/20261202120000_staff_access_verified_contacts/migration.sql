-- CreateEnum
CREATE TYPE "ContactKind" AS ENUM ('EMAIL', 'MOBILE');

-- CreateEnum
CREATE TYPE "InvitationStatus" AS ENUM ('PENDING', 'ACCEPTED', 'EXPIRED', 'REPLACED', 'REVOKED');

-- CreateEnum
CREATE TYPE "OtpPurpose" AS ENUM ('INVITATION', 'CONTACT_VERIFICATION', 'RECOVERY');

-- CreateEnum
CREATE TYPE "SystemActor" AS ENUM ('ICON_EMERGENCY_RECOVERY');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "HistoryAction" ADD VALUE 'INVITED';
ALTER TYPE "HistoryAction" ADD VALUE 'INVITATION_REPLACED';
ALTER TYPE "HistoryAction" ADD VALUE 'INVITATION_REVOKED';
ALTER TYPE "HistoryAction" ADD VALUE 'ACTIVATED';
ALTER TYPE "HistoryAction" ADD VALUE 'ROLE_CHANGED';
ALTER TYPE "HistoryAction" ADD VALUE 'REVOKED';
ALTER TYPE "HistoryAction" ADD VALUE 'PASSWORD_RESET';
ALTER TYPE "HistoryAction" ADD VALUE 'CONTACT_ADDED';
ALTER TYPE "HistoryAction" ADD VALUE 'CONTACT_VERIFIED';
ALTER TYPE "HistoryAction" ADD VALUE 'CONTACT_CORRECTED';
ALTER TYPE "HistoryAction" ADD VALUE 'PROFILE_EDITED';
ALTER TYPE "HistoryAction" ADD VALUE 'EMERGENCY_PASSWORD_RESET';
ALTER TYPE "HistoryAction" ADD VALUE 'EMERGENCY_CONTACT_CORRECTION';

-- AlterTable
ALTER TABLE "staff_users" ADD COLUMN     "contact_review_required" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "email_verified_at" TIMESTAMP(3),
ADD COLUMN     "must_change_password" BOOLEAN NOT NULL DEFAULT false,
ADD COLUMN     "phone_normalized" TEXT,
ADD COLUMN     "phone_verified_at" TIMESTAMP(3),
ADD COLUMN     "picture_media_type" TEXT,
ADD COLUMN     "picture_storage_key" TEXT,
ALTER COLUMN "email" DROP NOT NULL;

-- AlterTable
ALTER TABLE "history_entries" ADD COLUMN     "staff_user_id" UUID,
ADD COLUMN     "system_actor" "SystemActor",
ALTER COLUMN "created_by" DROP NOT NULL,
ALTER COLUMN "updated_by" DROP NOT NULL;

-- CreateTable
CREATE TABLE "staff_invitations" (
    "id" UUID NOT NULL,
    "contact_kind" "ContactKind" NOT NULL,
    "contact_value" TEXT NOT NULL,
    "role" "StaffRole" NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "status" "InvitationStatus" NOT NULL DEFAULT 'PENDING',
    "replaced_by_id" UUID,
    "staff_user_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" UUID NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "updated_by" UUID NOT NULL,

    CONSTRAINT "staff_invitations_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "otp_challenges" (
    "id" UUID NOT NULL,
    "purpose" "OtpPurpose" NOT NULL,
    "invitation_id" UUID,
    "staff_user_id" UUID,
    "channel" "ContactKind" NOT NULL,
    "destination" TEXT NOT NULL,
    "code_hmac" TEXT NOT NULL,
    "expires_at" TIMESTAMP(3) NOT NULL,
    "wrong_attempts" INTEGER NOT NULL DEFAULT 0,
    "send_count" INTEGER NOT NULL DEFAULT 1,
    "last_sent_at" TIMESTAMP(3) NOT NULL,
    "consumed_at" TIMESTAMP(3),
    "invalidated_at" TIMESTAMP(3),
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" UUID NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "updated_by" UUID NOT NULL,

    CONSTRAINT "otp_challenges_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "staff_invitations_replaced_by_id_key" ON "staff_invitations"("replaced_by_id");

-- CreateIndex
CREATE INDEX "staff_invitations_contact_value_status_idx" ON "staff_invitations"("contact_value", "status");

-- CreateIndex
CREATE INDEX "otp_challenges_invitation_id_idx" ON "otp_challenges"("invitation_id");

-- CreateIndex
CREATE INDEX "otp_challenges_staff_user_id_purpose_idx" ON "otp_challenges"("staff_user_id", "purpose");

-- CreateIndex
CREATE INDEX "history_entries_staff_user_id_created_at_idx" ON "history_entries"("staff_user_id", "created_at");

-- AddForeignKey
ALTER TABLE "staff_invitations" ADD CONSTRAINT "staff_invitations_replaced_by_id_fkey" FOREIGN KEY ("replaced_by_id") REFERENCES "staff_invitations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_invitations" ADD CONSTRAINT "staff_invitations_staff_user_id_fkey" FOREIGN KEY ("staff_user_id") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_invitations" ADD CONSTRAINT "staff_invitations_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "staff_invitations" ADD CONSTRAINT "staff_invitations_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "otp_challenges" ADD CONSTRAINT "otp_challenges_invitation_id_fkey" FOREIGN KEY ("invitation_id") REFERENCES "staff_invitations"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "otp_challenges" ADD CONSTRAINT "otp_challenges_staff_user_id_fkey" FOREIGN KEY ("staff_user_id") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "otp_challenges" ADD CONSTRAINT "otp_challenges_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "otp_challenges" ADD CONSTRAINT "otp_challenges_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_staff_user_id_fkey" FOREIGN KEY ("staff_user_id") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- Written by hand: Prisma cannot express these (VM-001 data-model.md, analysis U1 and X2).
-- Every history entry still has exactly one target; a staff account is now one of them (DEC-20). Replaces the
-- version set in 20261118120000_client_financial_management.
ALTER TABLE "history_entries" DROP CONSTRAINT "history_entries_target_ck";
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_target_ck" CHECK (num_nonnulls("vendor_id", "project_id", "document_id", "vendor_import_run_id", "client_advance_id", "client_quotation_id", "client_purchase_order_id", "staff_user_id") = 1);

-- Staff attribution, or the system actor ICON Emergency Recovery with no staff columns (DEC-27, SET-20; constitution III).
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_actor_ck" CHECK (("system_actor" IS NULL AND "created_by" IS NOT NULL AND "updated_by" IS NOT NULL) OR ("system_actor" IS NOT NULL AND "created_by" IS NULL AND "updated_by" IS NULL));

-- The system actor only on the two emergency events. Compared as text: the enum values are added above, in this same
-- migration, and PostgreSQL does not allow a newly added enum value to be used in the transaction that added it (X2).
ALTER TABLE "history_entries" ADD CONSTRAINT "history_entries_system_actor_ck" CHECK ("system_actor" IS NULL OR "action"::text IN ('EMERGENCY_PASSWORD_RESET', 'EMERGENCY_CONTACT_CORRECTION'));

-- One verified owner per staff phone number; unverified duplicates may exist and are flagged (FR-031, research R-06).
CREATE UNIQUE INDEX "staff_users_phone_normalized_verified_key" ON "staff_users" ("phone_normalized") WHERE "phone_verified_at" IS NOT NULL;

-- A verified phone has its normalised value; a verification time always belongs to a stored contact.
ALTER TABLE "staff_users" ADD CONSTRAINT "staff_users_phone_verified_ck" CHECK ("phone_verified_at" IS NULL OR "phone_normalized" IS NOT NULL);
ALTER TABLE "staff_users" ADD CONSTRAINT "staff_users_email_verified_ck" CHECK ("email_verified_at" IS NULL OR "email" IS NOT NULL);

-- One pending invitation per contact value (data-model.md, StaffInvitation).
CREATE UNIQUE INDEX "staff_invitations_pending_contact_key" ON "staff_invitations" ("contact_value") WHERE "status" = 'PENDING';

-- A replaced invitation names its replacement; an accepted one names the account it created.
ALTER TABLE "staff_invitations" ADD CONSTRAINT "staff_invitations_replaced_ck" CHECK (("status" = 'REPLACED') = ("replaced_by_id" IS NOT NULL));
ALTER TABLE "staff_invitations" ADD CONSTRAINT "staff_invitations_accepted_ck" CHECK (("status" = 'ACCEPTED') = ("staff_user_id" IS NOT NULL));

-- A code belongs to an invitation (invitation codes) or to a staff account (contact and recovery codes), never both.
ALTER TABLE "otp_challenges" ADD CONSTRAINT "otp_challenges_owner_ck" CHECK (num_nonnulls("invitation_id", "staff_user_id") = 1 AND (("purpose" = 'INVITATION') = ("invitation_id" IS NOT NULL)));
ALTER TABLE "otp_challenges" ADD CONSTRAINT "otp_challenges_counts_ck" CHECK ("wrong_attempts" >= 0 AND "send_count" >= 1);
