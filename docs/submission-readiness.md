# Submission readiness

## Required acceptance checklist

| Kenpath requirement | Implementation and evidence |
| --- | --- |
| React frontend, Express/Node API, PostgreSQL | client/, server/, server/schema.sql; same-origin hosted app |
| Register name/email/password; bcrypt storage; login | server/app.js; real PostgreSQL/API and browser tests |
| User-specific ownership | Authenticated owner predicates on every reading/report query; cross-user list/report/update/delete checks |
| Reading date, four slots, integer 40–600 inclusive | server/domain.js and SQL constraints; both bounds and invalid types tested |
| Required fields, no future dates | API validation plus native form validation; browser tests ensure invalid input sends no write |
| One reading per user/date/slot; maximum four | Composite unique key + four-slot CHECK; concurrent inserts tested |
| Add/view/edit/delete with clear errors | Browser CRUD, duplicate error, reload persistence and deletion tests |
| Daily report and slot list | Inclusive selected date, ordered slots and aggregate checks |
| Month-to-date report | First day through selected date inclusive; boundary tests |
| Whole previous-calendar-month report | January rollover and leap February tests; hosted aggregate checks |
| Highest, lowest, one-decimal average and count | PostgreSQL aggregation and UI formatting; API/hosted checks |
| Friendly empty state | Null aggregate/count-zero handling and browser empty-state checks |
| Public GitHub repository and regular commits | https://github.com/Ritik050105/sweety-assessment ; public status verified |
| README setup, database, server, client and tests | README.md, .env.example and operational notes |
| Synthetic demo seed | server/seed.js; existing demo data is preserved on subsequent runs |
| Screenshots or recording | Desktop/mobile/login/report screenshots under docs/screenshots/ fulfill this alternative; a recording is not required |
| Assumptions and improvements | README Notes, release-review.md and walkthrough.md |

## Completion of the preserved quality draft

The original branch remains intact for history. Its useful work is complete in master:
- Custom SVG brand and favicon, responsive layout and restrained interactions.
- Reduced motion, focus styles and keyboard skip link.
- Privacy/cookie and demo terms notices corrected to describe hosted and local behavior.
- Client/server 404 handling, error boundary and connection retry.
- Production configuration guards, proxy configuration and secret exclusions.
- Expired-session cleanup.
- Production build mode fix, preventing a local development .env from increasing the published bundle.
- Documentation, screenshots and browser/API verification.

server/config.js and its draft tests were superseded by server/runtime.js and runtime tests; there is no missing second configuration system.

## Final review fixes

A regression test reproduced a silent login failure when an upstream proxy supplied HTML with HTTP 200. The API client now reports the unreadable response clearly. Added tests cover that error, connection recovery and native reading validation.

The hosted verifier now selects existing seed data instead of assuming that seed data changes every day. It never rewrites the demo database to satisfy a screenshot assertion.

## Deliberately optional

Charts, pagination, Docker Compose, Redis, background jobs and doctor roles were optional in the brief and are not unfinished acceptance requirements. The small app already provides date filtering. Adding these immediately before submission would add scope and risk without resolving a required gap.

## Remaining owner action

Review the live demo, source and AI-assistance walkthrough, then approve the exact employer reply. No email has been sent by this task.

## Limits to disclose

Free Render hosting can sleep; the free database expires 25 January 2027. Only synthetic data is appropriate. This is not a medical device, a legally certified service or a fully audited production platform. Browser checks used Edge; Safari/Firefox, a full screen-reader audit and concurrent-load testing remain unverified. These limits are not concealed behind claims of zero lag or zero bugs.

