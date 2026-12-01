# UI contract: VM-005

VM-005 exposes no API. Its contract is with the other modules' data and with users.

| Area | Contract |
|---|---|
| Inputs | Uses only existing and module-owned API responses; adds no endpoint |
| Status text | Shown exactly as the owning module supplies it (FR-003) |
| Permissions | Controls hidden for roles the owning module refuses; the server still decides (FR-032, FR-040) |
| Navigation | Dashboard, Projects, Vendors, Staff (Administrators); every current page reachable (FR-006, SC-004) |
| Deep links | Dashboard and overview links to a milestone open the board at that milestone, expanded (FR-038) |
| Confirmations | Archive, removal and switch user ask first and state the owning module's consequence (FR-020) |
| Dates | Day, short month, year; 24-hour times; India Standard Time (FR-022) |
| Accessibility | WCAG 2.2 AA; 44-pixel touch targets on phones; usable at 200% zoom and with reduced motion (FR-024, FR-027) |
