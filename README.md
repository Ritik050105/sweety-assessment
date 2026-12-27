# Sweety

Live synthetic demo: **https://sweety-demo-yuq4.onrender.com**. Free hosting can take about a minute to wake.

A small glucose journal built with **React, Express/Node.js and PostgreSQL** for a take-home assignment.
Record up to four daily readings and review daily, month-to-date and previous-calendar-month reports.

This is an assignment demo with synthetic data, not a medical device, medical advice or a service for real patient data.

![Daily journal](docs/screenshots/02-daily-desktop.png)

## Run locally

Prerequisites: Node.js 22+ and npm. The lockfile records the exact dependencies.
Commands below run from the repository root. Use `localhost` in the browser.

### Option A: project-local PostgreSQL (used on Windows for this demo)

This optional development helper starts real PostgreSQL on **127.0.0.1:15432**.
It installs no Windows service and stores its database and generated password in ignored `.local-db/`.
The npm helper version has a beta suffix; it is development tooling, not an application dependency.

Terminal 1:

```powershell
npm ci
npm run db:local
```

On first run it creates the `sweety` and `sweety_test` databases and a local `.env` with a random database password.
It never overwrites an existing `.env`. Keep this terminal running. Ctrl+C stops the local database.

Terminal 2:

```powershell
npm run db:migrate
npm run db:seed
npm run dev
```

Terminal 3:

```powershell
npm run client
```

Open **http://localhost:5173**. The API listens on 127.0.0.1:3001; Vite proxies `/api` to it.
Use Ctrl+C in the app terminals to stop them.

### Option B: an existing PostgreSQL installation

Create an isolated application role and two databases in your own PostgreSQL installation.
For example, in psql as an administrator:

```sql
CREATE ROLE sweety LOGIN PASSWORD 'choose-a-local-password';
CREATE DATABASE sweety OWNER sweety;
CREATE DATABASE sweety_test OWNER sweety;
```

Copy `.env.example` to `.env`, then set the two database URLs using that role, password and database port.
Do not use real patient data. Run `npm ci`, migration, seed, server and client as above, without `db:local`.
The schema script is idempotent for this initial schema; it is not a general migration framework.

### Demo login

- Email: `demo@sweety.example`
- Password: `SweetyDemo2026!`

The seed creates synthetic readings on today, the first of this month, and the first/last of the previous month (UTC).
If the demo account already exists, it leaves it unchanged. On the hosted demo, select **1 December 2026** to see the verified sample readings; an empty day is expected when no readings were recorded.
The public demo password is intentional and must never be reused for a real account.

## Tests and build

```powershell
npm test
npm run test:integration
npm run test:browser
npm run build
```

- **Domain tests:** run without a database; glucose bounds/types, date validity, future dates, leap years and year rollover.
- **API integration tests:** require the database process and `TEST_DATABASE_URL`. They start the real Express app on an ephemeral HTTP port and use real PostgreSQL. Each run creates its own randomly named schema and drops only that schema afterward. They verify bcrypt, login/logout, ownership, spoofed owner IDs, concurrency, database constraints, aggregation and session expiry.
- **Browser tests:** require the seeded app at http://localhost:5173 and the API. Use installed Edge on Windows. On other platforms run `npx playwright install chromium` once. Tests register a synthetic account, exercise CRUD and reports, then remove that test account. They also regenerate demo screenshots.
- **Build:** creates `dist/`. To serve this built client directly from Express, set `APP_ORIGIN=http://localhost:3001` in your local `.env`, run `npm start`, and open that origin. Restore `APP_ORIGIN=http://localhost:5173` for Vite development.

Verified on Windows on 27 December 2026: **10 domain/runtime + 7 API + 7 browser tests passed (24 total)**, and the client build passed.
See [verification details](docs/verification.md). The polished hosted HTTPS demo passed 28 browser/API/security checks on revision 58dadf0 (see hosted verification). External PostgreSQL setup instructions were not separately tested.

## Environment variables

| Variable | Purpose |
| --- | --- |
| DATABASE_URL | PostgreSQL connection URL for the app, migration and seed |
| TEST_DATABASE_URL | Dedicated database URL for isolated integration-test schemas |
| PORT | API port; default 3001 (Vite proxy also expects 3001) |
| APP_ORIGIN | Exact browser origin allowed for mutations; http://localhost:5173 in development |
| NODE_ENV | development locally; production enables Secure session cookies and requires HTTPS |
| TRUST_PROXY_HOPS | 0 locally; 1 only behind the single trusted Render reverse proxy |
| RENDER_EXTERNAL_URL | Render-provided HTTPS origin, used when APP_ORIGIN is omitted |
| LOCAL_DB_PORT | Optional project-local PostgreSQL port; default 15432; keep database URLs consistent |

No JWT or session-signing secret is required: opaque random session tokens are stored as hashes in PostgreSQL.
Never commit `.env` or `.local-db/`; both are ignored.

## How it works

- `server/domain.js`: four slots, validation and calendar ranges.
- `server/schema.sql`: users, sessions and readings. A unique `(user_id, date, slot)` key prevents duplicates under concurrency. Combined with four allowed slots, it also limits each day to four readings.
- `server/app.js`: bcrypt (cost 12), seven-day opaque sessions in HttpOnly/SameSite cookies, origin/header checks on mutations, auth throttling and parameterized SQL.
- Every reading query and report uses the authenticated user ID. A caller cannot choose another owner through request JSON. Unauthorized edits/deletes return 404.
- `client/main.jsx`: registration/login, date selection, reading CRUD and reports. Requests use the same origin through Vite's proxy.
- Empty reports return count 0 and null min/max/average; the UI shows a friendly message instead of invented zero glucose values.

See [the annotated walkthrough](docs/walkthrough.md) for the request flow and a short demo sequence.

## API

All paths start with `/api`. Mutations send JSON with `Origin: <APP_ORIGIN>` and `X-Sweety-Request: 1`.

| Method | Path | Purpose |
| --- | --- | --- |
| POST | /auth/register | name, email, password; registers and logs in |
| POST | /auth/login | email, password; starts session |
| POST | /auth/logout | revokes current session |
| GET | /auth/me | current user and UTC today |
| GET | /readings?date=YYYY-MM-DD | selected day's own readings |
| POST | /readings | date, slot, numeric integer value |
| PUT | /readings/:id | replace date, slot and value of own reading |
| DELETE | /readings/:id | delete own reading |
| GET | /reports?type=daily&date=YYYY-MM-DD | daily / month-to-date / monthly |
| GET | /health | database readiness and UTC date |

Reading slots: `Morning (fasting)`, `After breakfast`, `After lunch`, `After dinner`.
Glucose must be an integer from 40 through 600 mg/dL, inclusive.

## Screenshots

- [Login](docs/screenshots/01-login.png)
- [Daily desktop](docs/screenshots/02-daily-desktop.png)
- [Previous month](docs/screenshots/03-previous-month.png)
- [Mobile](docs/screenshots/04-daily-mobile.png)
- [Hosted login](docs/screenshots/hosted-login.png)
- [Hosted desktop](docs/screenshots/hosted-desktop.png)
- [Hosted mobile](docs/screenshots/hosted-mobile.png)

All screenshots show only the synthetic demo account.

## Notes

- All dates use **UTC**, explicitly labelled in the UI. This avoids machine-local daylight-saving differences. A real multi-timezone product would need a user timezone setting.
- Dates before 1900 and future dates are rejected. Email addresses are trimmed and lowercased. Passwords require at least 8 characters and no more than 72 UTF-8 bytes, matching bcrypt's input limit.
- Monthly means the entire previous calendar month relative to the selected date. For 15 October: daily = 15 October, month-to-date = 1–15 October, monthly = 1–30 September.
- Average is rounded in PostgreSQL to one decimal; the UI always displays that decimal.
- Improvements with more time: split the small app into focused components/routes, add versioned migrations, password recovery, broader accessibility/browser testing and configurable timezones. A real production service would also need a least-privilege database role, shared rate limiting and operational monitoring beyond the demo.
- Optional Redis, doctor roles, background jobs and charts are deliberately omitted to keep the required workflow understandable.
- AI assistance was used to implement, test and document this project. The candidate should review and understand every change before submission; this repository does not claim unaided human authorship.
- The demo is deployed at https://sweety-demo-yuq4.onrender.com. Source: https://github.com/Ritik050105/sweety-assessment. The deployed application code is revision 58dadf0; later documentation records its verification.

## Release and hosting

See [submission readiness](docs/submission-readiness.md), [release review](docs/release-review.md), [deployment notes](docs/deployment.md) and [hosted verification](docs/hosted-verification.json). The demo database expires on 25 January 2027; free hosting may sleep. No employer email has been sent.
