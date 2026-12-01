# Data model: VM-005

VM-005 stores nothing (spec: Key Entities: none).

## Presentation models (not stored)

| Model | Source | Rule |
|---|---|---|
| Status pill | Status text from VM-001, VM-002, VM-004 or VM-006 | Treatment from the VM-005-FR-003 tables; text always shown (FR-025) |
| Navigation item | Fixed list | Staff only for Administrators (FR-006, FR-032) |
| Profile control | `GET /api/auth/me` (VM-001) | Picture or default avatar, name, role, verified contacts (FR-007) |
| Progress cue | VM-002 project progress | "All tasks done" only at 100% with at least one task; stores nothing (FR-028, FR-030) |
| List preferences | Browser storage (existing `list-prefs.ts`) | Sort and view only; per browser (VM-001-FR-057) |
