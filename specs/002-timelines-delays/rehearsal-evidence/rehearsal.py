"""VM-002 T030 rehearsal evidence. Reads the original `vendor` database only inside read-only transactions; writes only to
the copy `vendor_vm002_rehearsal` (the idempotency re-run). Prints a JSON summary."""
import json
import subprocess
import sys

CONTAINER = 'vendor-management-db-1'
COPY = 'vendor_vm002_rehearsal'
ORIGINAL = 'vendor'
assert COPY != ORIGINAL


def psql(db, sql, read_only=True):
    env = ['-e', 'PGOPTIONS=-c default_transaction_read_only=on'] if read_only else []
    out = subprocess.run(['docker', 'exec', '-i', *env, CONTAINER, 'psql', '-U', 'vendor', '-d', db, '-At', '-F', '\t', '-v', 'ON_ERROR_STOP=1'],
                         input=sql.encode(), capture_output=True)
    if out.returncode:
        sys.exit(out.stderr.decode())
    return [line.split('\t') for line in out.stdout.decode().splitlines() if line]


# Columns each pre-existing table had before the migration, read from the original.
columns = {}
for table, column in psql(ORIGINAL, "SELECT table_name, column_name FROM information_schema.columns WHERE table_schema='public' ORDER BY table_name, ordinal_position"):
    columns.setdefault(table, []).append(column)


def table_hashes(db):
    parts = []
    for table, cols in sorted(columns.items()):
        cols_sql = ', '.join(f'"{c}"' for c in cols)
        parts.append(f"SELECT '{table}', count(*), md5(coalesce(string_agg(r::text, '|' ORDER BY r::text), '')) FROM (SELECT {cols_sql} FROM \"{table}\") r")
    return {row[0]: (row[1], row[2]) for row in psql(db, ' UNION ALL '.join(parts) + ';')}


original = table_hashes(ORIGINAL)
copy = table_hashes(COPY)
changed = {t: {'original': original[t], 'copy': copy[t]} for t in original if original[t] != copy[t]}

one = lambda db, sql: psql(db, sql)[0][0]
summary = {
    'pre_existing_tables_compared': len(original),
    'pre_existing_tables_changed_in_copy': changed,
    'legacy_items': psql(COPY, "SELECT item_type, archived, responsible_kind, count(*) FROM timeline_items GROUP BY 1,2,3 ORDER BY 1,2,3"),
    'milestones': psql(COPY, "SELECT responsible_kind, count(*) FROM milestones GROUP BY 1 ORDER BY 1"),
    'milestones_from_legacy_milestones': one(COPY, "SELECT count(*) FROM milestones m JOIN timeline_items t ON t.id = m.legacy_timeline_item_id WHERE t.item_type = 'MILESTONE'"),
    'milestones_from_vendor_activities': one(COPY, "SELECT count(*) FROM milestones m JOIN timeline_items t ON t.id = m.legacy_timeline_item_id WHERE t.item_type = 'ACTIVITY'"),
    'milestone_vendors': one(COPY, "SELECT count(*) FROM milestone_vendors WHERE removed_at IS NULL"),
    'tasks': psql(COPY, "SELECT CASE WHEN milestone_id IS NULL THEN 'standalone' ELSE 'in milestone' END, status, count(*) FROM tasks GROUP BY 1,2 ORDER BY 1,2"),
    'task_status_changes': psql(COPY, "SELECT source, (old_status IS NULL)::text, count(*) FROM task_status_changes GROUP BY 1,2"),
    'milestone_status_changes': one(COPY, "SELECT count(*) FROM milestone_status_changes"),
    'unconverted_active_items': one(COPY, "SELECT count(*) FROM timeline_items t WHERE NOT t.archived AND NOT EXISTS (SELECT 1 FROM milestones m WHERE m.legacy_timeline_item_id = t.id) AND NOT EXISTS (SELECT 1 FROM tasks k WHERE k.legacy_timeline_item_id = t.id)"),
    'converted_archived_items': one(COPY, "SELECT count(*) FROM timeline_items t WHERE t.archived AND (EXISTS (SELECT 1 FROM milestones m WHERE m.legacy_timeline_item_id = t.id) OR EXISTS (SELECT 1 FROM tasks k WHERE k.legacy_timeline_item_id = t.id))"),
    'schedules': psql(COPY, "SELECT archived::text, (milestone_id IS NOT NULL)::text, count(*) FROM work_schedules GROUP BY 1,2 ORDER BY 1,2"),
    'flags': psql(COPY, """SELECT f.entity, f.reason,
        coalesce((SELECT p.name || ' · ' || ws.task || ' (' || v.name || ', ' || ws.work_date || CASE WHEN ws.archived THEN ', archived' ELSE '' END || ')'
                  FROM work_schedules ws JOIN projects p ON p.id = ws.project_id JOIN vendors v ON v.id = ws.vendor_id WHERE ws.id = f.entity_id),
                 (SELECT p.name || ' · ' || t.name FROM timeline_items t JOIN projects p ON p.id = t.project_id WHERE t.id = f.entity_id)) AS record
        FROM legacy_reconciliation_flags f ORDER BY 1, 3"""),
    'conversions': psql(COPY, """SELECT p.name, t.item_type, t.name, t.archived::text,
        coalesce(m.name, '') AS milestone, coalesce(k.name, '') AS task, coalesce(k.status::text, '') AS task_status,
        coalesce((SELECT string_agg(v.name, ', ' ORDER BY v.name) FROM milestone_vendors mv JOIN vendors v ON v.id = mv.vendor_id WHERE mv.milestone_id = coalesce(m.id, k.milestone_id) AND mv.removed_at IS NULL), '') AS vendors
        FROM timeline_items t JOIN projects p ON p.id = t.project_id
        LEFT JOIN milestones m ON m.legacy_timeline_item_id = t.id
        LEFT JOIN tasks k ON k.legacy_timeline_item_id = t.id
        ORDER BY p.name, t.deadline, t.name"""),
    'derived_milestone_status': psql(COPY, """SELECT m.name, CASE
          WHEN count(k.id) FILTER (WHERE NOT k.archived) = 0 OR bool_and(k.status = 'NOT_STARTED') FILTER (WHERE NOT k.archived) THEN 'NOT_STARTED'
          WHEN bool_and(k.status = 'DONE') FILTER (WHERE NOT k.archived) THEN 'COMPLETED' ELSE 'IN_PROGRESS' END,
          count(k.id) FILTER (WHERE NOT k.archived AND k.status = 'DONE') || ' of ' || count(k.id) FILTER (WHERE NOT k.archived)
        FROM milestones m LEFT JOIN tasks k ON k.milestone_id = m.id GROUP BY m.id, m.name ORDER BY m.name"""),
}

if len(sys.argv) > 1 and sys.argv[1] == '--rerun':
    new_tables = ['milestones', 'milestone_vendors', 'tasks', 'task_status_changes', 'milestone_status_changes', 'legacy_reconciliation_flags']
    def snapshot():
        rows = psql(COPY, ' UNION ALL '.join(f"SELECT '{t}', count(*)::text, md5(coalesce(string_agg(r::text, '|' ORDER BY r::text), '')) FROM \"{t}\" r" for t in new_tables + ['work_schedules', 'timeline_items', 'delays', 'coordination_issues']) + ';')
        return {r[0]: (r[1], r[2]) for r in rows}
    before = snapshot()
    sql = open('c:/Users/ASUS/Documents/Projects/Vendor-Management/api/prisma/migrations/20261203120100_legacy_timeline_to_milestones/migration.sql', encoding='utf-8').read()
    psql(COPY, sql, read_only=False)
    after = snapshot()
    summary['idempotency_rerun'] = {'tables_checked': len(before), 'changed': {t: [before[t], after[t]] for t in before if before[t] != after[t]}}

print(json.dumps(summary, indent=1, ensure_ascii=False))
