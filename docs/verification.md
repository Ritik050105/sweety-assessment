# Local verification checkpoint

Verified 24 December 2026 on the requested Windows PC, in the dedicated Sweety folder.

| Check | Result |
| --- | --- |
| Domain suite | 8 passed |
| Real PostgreSQL + HTTP API suite | 7 passed |
| Edge browser workflow + responsive screenshots | 2 passed |
| Vite production client build | Passed |
| npm dependency audit after install | 0 known vulnerabilities reported at install time |
| Desktop and 390px mobile screenshots | Visually inspected; no horizontal overflow |
| Public repository / external submission | Not performed; pending owner review |

The API suite checks bcrypt storage, normalized email, wrong password, cookie attributes, logout, expired sessions, untrusted origins, numeric/date errors, spoofed ownership, cross-user reads/updates/deletes/reports, concurrent duplicates, four-slot limits, update conflicts, inclusive reports and direct database constraints.

The browser suite checks registration, add/duplicate/edit/reload/report/delete/logout through the UI. It removes only its synthetic test account afterward. The screenshots use the seeded demo account.

The optional project-local PostgreSQL package supplies real PostgreSQL binaries and keeps its cluster in ignored .local-db/. No Windows service or cloud database was created. External PostgreSQL installation instructions, HTTPS deployment, Safari/Firefox and a formal accessibility audit remain unverified.

This is an implementation checkpoint ready for the owner's review, not a claim that the candidate has personally reviewed or authored every line.
