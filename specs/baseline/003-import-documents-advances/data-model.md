# Data model: VM-003

No schema change. Audit fields are on every model.

## Owned (existing)

- **VendorImportPreview**: uploader, cell values (cleared on confirmation, cancellation or expiry), expiry 30 minutes (FR-006, FR-007).
- **VendorImportRun** and **VendorImportRow**: import history and each row's outcome and reason (FR-008, FR-009).
- **Document**: vendor or project, title, type (Agreement, Drawing, Registration certificate, Photo, Other; project only: Quotation, Purchase order, Payment proof), note, storage key, media type, size, archived. Never deleted (FR-012 to FR-016).

## Read from other modules

Client advances and receipts (VM-006); vendors and projects, completion date (VM-001).

## Derived (not stored)

| Value | Rule |
|---|---|
| Ordinary-document retention start | The project's completion date under VM-001-FR-055 when Completed; otherwise not started (FR-025) |
| Vendor-only document retention | For as long as the vendor record exists (FR-026) |
