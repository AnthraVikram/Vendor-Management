-- VM-002 T028: move Feature 002 timeline items into milestones and tasks (spec section 16.1, SET-13, DEC-23; research R-02).
-- Additive only: no legacy row (timeline items, progress updates, date and responsibility changes, delays, issues,
-- history) is updated or deleted. The only change to an existing row is setting work_schedules.milestone_id on a schedule
-- that matches exactly one activity (DEC-23.3). New rows are attributed to the legacy item's creator. Records that cannot
-- be matched with certainty are flagged in legacy_reconciliation_flags for the Product Owner's report (DEC-33).
-- Safe to run again: converted items, linked schedules and flagged records are skipped.
DO $$
DECLARE
  item RECORD;
  sched RECORD;
  new_milestone UUID;
  new_task UUID;
  new_status "TaskStatus";
  vendor_linked BOOLEAN;
  candidates INTEGER;
  candidate_milestone UUID;
BEGIN
  FOR item IN
    SELECT ti.*,
      (SELECT pu.status FROM timeline_progress_updates pu WHERE pu.timeline_item_id = ti.id ORDER BY pu.seq DESC LIMIT 1) AS latest_status
    FROM timeline_items ti
    WHERE ti.archived = false -- DEC-23.4: archived items stay archived legacy records
      AND NOT EXISTS (SELECT 1 FROM milestones m WHERE m.legacy_timeline_item_id = ti.id)
      AND NOT EXISTS (SELECT 1 FROM tasks t WHERE t.legacy_timeline_item_id = ti.id)
    ORDER BY ti.created_at, ti.id
  LOOP
    -- Item 7: a vendor is moved only while it still has a current link to the project; otherwise it is flagged.
    vendor_linked := item.responsible_kind = 'VENDOR' AND item.responsible_vendor_id IS NOT NULL AND EXISTS (
      SELECT 1 FROM vendor_project_links l
      WHERE l.vendor_id = item.responsible_vendor_id AND l.project_id = item.project_id AND l.removed_at IS NULL
    );
    new_milestone := NULL;

    -- Item 5 (legacy milestone) and item 1 (vendor-assigned activity, DEC-23.2): a milestone named after the item, its
    -- target date the old deadline (items 3 and 5). The planned date and the legacy status stay in the legacy record.
    IF item.item_type = 'MILESTONE' OR item.responsible_kind = 'VENDOR' THEN
      new_milestone := gen_random_uuid();
      INSERT INTO milestones (id, project_id, name, description, target_date, responsible_kind, archived, legacy_timeline_item_id, created_at, created_by, updated_at, updated_by)
      VALUES (
        new_milestone, item.project_id, item.name, item.description, item.deadline,
        (CASE
          WHEN item.responsible_kind = 'FIRM_TEAM' THEN 'FIRM_TEAM'
          WHEN vendor_linked THEN 'VENDORS'
          ELSE 'NONE'
        END)::"MilestoneResponsibleKind",
        false, item.id, now(), item.created_by, now(), item.created_by
      );
      IF vendor_linked THEN
        INSERT INTO milestone_vendors (id, milestone_id, vendor_id, created_at, created_by, updated_at, updated_by)
        VALUES (gen_random_uuid(), new_milestone, item.responsible_vendor_id, now(), item.created_by, now(), item.created_by);
      ELSIF item.responsible_kind = 'VENDOR' THEN
        INSERT INTO legacy_reconciliation_flags (id, entity, entity_id, reason, created_at, created_by, updated_at, updated_by)
        VALUES (gen_random_uuid(), 'RESPONSIBILITY', item.id,
          'The responsible vendor has no current link to the project, so it was not assigned to the new milestone. The legacy record keeps it.',
          now(), item.created_by, now(), item.created_by)
        ON CONFLICT (entity, entity_id) DO NOTHING;
      END IF;
    END IF;

    -- Items 1 and 2: every activity becomes a task, inside its new milestone or standalone (no artificial milestone).
    -- Item 4: the latest legacy update gives its status; no update is Not Started. Item 8: one MIGRATED entry, no other.
    IF item.item_type = 'ACTIVITY' THEN
      new_status := COALESCE(item.latest_status::text, 'NOT_STARTED')::"TaskStatus";
      new_task := gen_random_uuid();
      INSERT INTO tasks (id, project_id, milestone_id, name, description, status, archived, legacy_timeline_item_id, created_at, created_by, updated_at, updated_by)
      VALUES (new_task, item.project_id, new_milestone, item.name, item.description, new_status, false, item.id, now(), item.created_by, now(), item.created_by);
      INSERT INTO task_status_changes (id, task_id, old_status, new_status, source, created_at, created_by, updated_at, updated_by)
      VALUES (gen_random_uuid(), new_task, NULL, new_status, 'MIGRATED', now(), item.created_by, now(), item.created_by);
    END IF;
  END LOOP;

  -- Item 6, DEC-23.3: a schedule joins the milestone made from the one activity with the same project and vendor. Any
  -- other same-vendor activity, archived ones included, makes the match ambiguous, and nothing is guessed from dates or
  -- names. Unmatched schedules keep a null milestone, with their prices and costing sheets, and are flagged.
  FOR sched IN
    SELECT ws.* FROM work_schedules ws
    WHERE ws.milestone_id IS NULL
      AND NOT EXISTS (SELECT 1 FROM legacy_reconciliation_flags f WHERE f.entity = 'WORK_SCHEDULE' AND f.entity_id = ws.id)
    ORDER BY ws.created_at, ws.id
  LOOP
    SELECT count(*) INTO candidates
    FROM timeline_items ti
    WHERE ti.project_id = sched.project_id AND ti.item_type = 'ACTIVITY' AND ti.responsible_kind = 'VENDOR' AND ti.responsible_vendor_id = sched.vendor_id;

    candidate_milestone := NULL;
    IF candidates = 1 THEN
      SELECT m.id INTO candidate_milestone
      FROM timeline_items ti JOIN milestones m ON m.legacy_timeline_item_id = ti.id
      WHERE ti.project_id = sched.project_id AND ti.item_type = 'ACTIVITY' AND ti.responsible_kind = 'VENDOR' AND ti.responsible_vendor_id = sched.vendor_id;
    END IF;

    IF candidate_milestone IS NOT NULL THEN
      UPDATE work_schedules SET milestone_id = candidate_milestone WHERE id = sched.id;
    ELSE
      INSERT INTO legacy_reconciliation_flags (id, entity, entity_id, reason, created_at, created_by, updated_at, updated_by)
      VALUES (gen_random_uuid(), 'WORK_SCHEDULE', sched.id,
        CASE
          WHEN candidates = 0 THEN 'No activity on this project names this vendor, so the schedule could not be linked to a milestone.'
          WHEN candidates = 1 THEN 'The one matching activity is archived and was not converted, so the schedule could not be linked to a milestone.'
          ELSE 'More than one activity on this project names this vendor, so the schedule could not be linked to a milestone without guessing.'
        END,
        now(), sched.created_by, now(), sched.created_by)
      ON CONFLICT (entity, entity_id) DO NOTHING;
    END IF;
  END LOOP;
END $$;
