-- VM-002 T002: additive schema for milestones and tasks (data-model.md). Legacy timeline tables are unchanged.

-- CreateEnum
CREATE TYPE "MilestoneResponsibleKind" AS ENUM ('NONE', 'FIRM_TEAM', 'VENDORS');

-- CreateEnum
CREATE TYPE "TaskStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'DONE');

-- CreateEnum
CREATE TYPE "MilestoneStatus" AS ENUM ('NOT_STARTED', 'IN_PROGRESS', 'COMPLETED');

-- CreateEnum
CREATE TYPE "TaskStatusSource" AS ENUM ('STAFF', 'MIGRATED');

-- CreateEnum
CREATE TYPE "ReconciliationEntity" AS ENUM ('TIMELINE_ITEM', 'WORK_SCHEDULE', 'RESPONSIBILITY', 'STATUS');

-- AlterTable
ALTER TABLE "work_schedules" ADD COLUMN     "milestone_id" UUID;

-- AlterTable
ALTER TABLE "delays" ADD COLUMN     "milestone_id" UUID,
ADD COLUMN     "task_id" UUID;

-- AlterTable
ALTER TABLE "coordination_issues" ADD COLUMN     "milestone_id" UUID,
ADD COLUMN     "task_id" UUID;

-- CreateTable
CREATE TABLE "milestones" (
    "id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "target_date" DATE,
    "responsible_kind" "MilestoneResponsibleKind" NOT NULL DEFAULT 'NONE',
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "legacy_timeline_item_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" UUID NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "updated_by" UUID NOT NULL,

    CONSTRAINT "milestones_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "milestone_vendors" (
    "id" UUID NOT NULL,
    "milestone_id" UUID NOT NULL,
    "vendor_id" UUID NOT NULL,
    "removed_at" TIMESTAMP(3),
    "removed_by" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" UUID NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "updated_by" UUID NOT NULL,

    CONSTRAINT "milestone_vendors_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "tasks" (
    "id" UUID NOT NULL,
    "project_id" UUID NOT NULL,
    "milestone_id" UUID,
    "name" TEXT NOT NULL,
    "description" TEXT,
    "status" "TaskStatus" NOT NULL DEFAULT 'NOT_STARTED',
    "archived" BOOLEAN NOT NULL DEFAULT false,
    "legacy_timeline_item_id" UUID,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" UUID NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "updated_by" UUID NOT NULL,

    CONSTRAINT "tasks_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "task_status_changes" (
    "id" UUID NOT NULL,
    "task_id" UUID NOT NULL,
    "old_status" "TaskStatus",
    "new_status" "TaskStatus" NOT NULL,
    "source" "TaskStatusSource" NOT NULL,
    "seq" SERIAL NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" UUID NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "updated_by" UUID NOT NULL,

    CONSTRAINT "task_status_changes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "milestone_status_changes" (
    "id" UUID NOT NULL,
    "milestone_id" UUID NOT NULL,
    "old_status" "MilestoneStatus" NOT NULL,
    "new_status" "MilestoneStatus" NOT NULL,
    "trigger_task_id" UUID,
    "automatic" BOOLEAN NOT NULL DEFAULT true,
    "seq" SERIAL NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" UUID NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "updated_by" UUID NOT NULL,

    CONSTRAINT "milestone_status_changes_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "legacy_reconciliation_flags" (
    "id" UUID NOT NULL,
    "entity" "ReconciliationEntity" NOT NULL,
    "entity_id" UUID NOT NULL,
    "reason" TEXT NOT NULL,
    "created_at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "created_by" UUID NOT NULL,
    "updated_at" TIMESTAMP(3) NOT NULL,
    "updated_by" UUID NOT NULL,

    CONSTRAINT "legacy_reconciliation_flags_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "milestones_legacy_timeline_item_id_key" ON "milestones"("legacy_timeline_item_id");

-- CreateIndex
CREATE INDEX "milestones_project_id_archived_idx" ON "milestones"("project_id", "archived");

-- CreateIndex
CREATE INDEX "milestone_vendors_milestone_id_idx" ON "milestone_vendors"("milestone_id");

-- CreateIndex
CREATE INDEX "milestone_vendors_vendor_id_idx" ON "milestone_vendors"("vendor_id");

-- CreateIndex
CREATE UNIQUE INDEX "tasks_legacy_timeline_item_id_key" ON "tasks"("legacy_timeline_item_id");

-- CreateIndex
CREATE INDEX "tasks_project_id_archived_idx" ON "tasks"("project_id", "archived");

-- CreateIndex
CREATE INDEX "tasks_milestone_id_idx" ON "tasks"("milestone_id");

-- CreateIndex
CREATE UNIQUE INDEX "task_status_changes_seq_key" ON "task_status_changes"("seq");

-- CreateIndex
CREATE INDEX "task_status_changes_task_id_seq_idx" ON "task_status_changes"("task_id", "seq");

-- CreateIndex
CREATE UNIQUE INDEX "milestone_status_changes_seq_key" ON "milestone_status_changes"("seq");

-- CreateIndex
CREATE INDEX "milestone_status_changes_milestone_id_seq_idx" ON "milestone_status_changes"("milestone_id", "seq");

-- CreateIndex
CREATE UNIQUE INDEX "legacy_reconciliation_flags_entity_entity_id_key" ON "legacy_reconciliation_flags"("entity", "entity_id");

-- AddForeignKey
ALTER TABLE "work_schedules" ADD CONSTRAINT "work_schedules_milestone_id_fkey" FOREIGN KEY ("milestone_id") REFERENCES "milestones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delays" ADD CONSTRAINT "delays_milestone_id_fkey" FOREIGN KEY ("milestone_id") REFERENCES "milestones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "delays" ADD CONSTRAINT "delays_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coordination_issues" ADD CONSTRAINT "coordination_issues_milestone_id_fkey" FOREIGN KEY ("milestone_id") REFERENCES "milestones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "coordination_issues" ADD CONSTRAINT "coordination_issues_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "milestones" ADD CONSTRAINT "milestones_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "milestones" ADD CONSTRAINT "milestones_legacy_timeline_item_id_fkey" FOREIGN KEY ("legacy_timeline_item_id") REFERENCES "timeline_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "milestones" ADD CONSTRAINT "milestones_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "milestones" ADD CONSTRAINT "milestones_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "milestone_vendors" ADD CONSTRAINT "milestone_vendors_milestone_id_fkey" FOREIGN KEY ("milestone_id") REFERENCES "milestones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "milestone_vendors" ADD CONSTRAINT "milestone_vendors_vendor_id_fkey" FOREIGN KEY ("vendor_id") REFERENCES "vendors"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "milestone_vendors" ADD CONSTRAINT "milestone_vendors_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "milestone_vendors" ADD CONSTRAINT "milestone_vendors_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "milestone_vendors" ADD CONSTRAINT "milestone_vendors_removed_by_fkey" FOREIGN KEY ("removed_by") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_project_id_fkey" FOREIGN KEY ("project_id") REFERENCES "projects"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_milestone_id_fkey" FOREIGN KEY ("milestone_id") REFERENCES "milestones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_legacy_timeline_item_id_fkey" FOREIGN KEY ("legacy_timeline_item_id") REFERENCES "timeline_items"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_status_changes" ADD CONSTRAINT "task_status_changes_task_id_fkey" FOREIGN KEY ("task_id") REFERENCES "tasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_status_changes" ADD CONSTRAINT "task_status_changes_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "task_status_changes" ADD CONSTRAINT "task_status_changes_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "milestone_status_changes" ADD CONSTRAINT "milestone_status_changes_milestone_id_fkey" FOREIGN KEY ("milestone_id") REFERENCES "milestones"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "milestone_status_changes" ADD CONSTRAINT "milestone_status_changes_trigger_task_id_fkey" FOREIGN KEY ("trigger_task_id") REFERENCES "tasks"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "milestone_status_changes" ADD CONSTRAINT "milestone_status_changes_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "milestone_status_changes" ADD CONSTRAINT "milestone_status_changes_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "legacy_reconciliation_flags" ADD CONSTRAINT "legacy_reconciliation_flags_created_by_fkey" FOREIGN KEY ("created_by") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "legacy_reconciliation_flags" ADD CONSTRAINT "legacy_reconciliation_flags_updated_by_fkey" FOREIGN KEY ("updated_by") REFERENCES "staff_users"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- One current responsibility row per milestone and vendor; ended rows are kept (data-model.md MilestoneVendor).
CREATE UNIQUE INDEX "milestone_vendors_current_key" ON "milestone_vendors"("milestone_id", "vendor_id") WHERE "removed_at" IS NULL;
ALTER TABLE "milestone_vendors" ADD CONSTRAINT "milestone_vendors_removed_ck" CHECK (("removed_at" IS NULL) = ("removed_by" IS NULL));

-- A name is required (FR-002, FR-012).
ALTER TABLE "milestones" ADD CONSTRAINT "milestones_name_ck" CHECK (char_length(btrim("name")) > 0);
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_name_ck" CHECK (char_length(btrim("name")) > 0);

-- Only a task's first, migrated entry has no previous status (SET-13 item 8); a staff move always changes the status.
ALTER TABLE "task_status_changes" ADD CONSTRAINT "task_status_changes_source_ck" CHECK (
  ("source" = 'MIGRATED' AND "old_status" IS NULL) OR ("source" = 'STAFF' AND "old_status" IS NOT NULL AND "old_status" <> "new_status")
);
ALTER TABLE "milestone_status_changes" ADD CONSTRAINT "milestone_status_changes_change_ck" CHECK ("old_status" <> "new_status");

-- At most one of the legacy item, a milestone or a task besides the project (research R-04).
ALTER TABLE "delays" ADD CONSTRAINT "delays_target_ck" CHECK (num_nonnulls("timeline_item_id", "milestone_id", "task_id") <= 1);
ALTER TABLE "coordination_issues" ADD CONSTRAINT "coordination_issues_target_ck" CHECK (num_nonnulls("timeline_item_id", "milestone_id", "task_id") <= 1);
