# Release review — 27 December 2026

One assistant performed these responsibilities sequentially. No separate agents, independent reviewers or human sign-off are claimed.

| Responsibility | Review and outcome |
| --- | --- |
| Product / requirements | Mapped the Kenpath brief to registration, bcrypt login, user-owned CRUD, all value/date/slot limits, daily/MTD/previous-month reports, synthetic seed, README and screenshots. Public GitHub source approved after review; employer submission remains a separate approval gate. |
| UX / brand | Custom S-and-dot SVG mark; pine #146b5d, ink #203b37, cream #fff9ed and marigold #edc777. Responsive cards, explicit UTC dates, labels, friendly empty/error states, keyboard skip link and restrained hover transitions. Reduced motion disables transitions/animations. No claim of trademark clearance or global logo uniqueness. |
| Engineering / security | Parameterized SQL, owner predicates, database constraints, bcrypt cost 12, opaque hashed session tokens, seven-day expiry, HttpOnly/SameSite/Secure cookies, exact-origin/header checks, rate limiting and HTTPS production validation. Separate hosted synthetic database; no local data transferred. |
| QA / release | 10 domain/runtime tests, 7 real PostgreSQL/API tests, 7 browser tests and a production build passed. Hosted end-to-end evidence (28 checks passed on the polished revision) is in hosted-verification.json. Readiness uses /api/health. |

## Architecture

React calls the same-origin Express API. Express validates input and resolves the authenticated session, then queries PostgreSQL with the authenticated owner ID. Render serves the built React assets and API together. PostgreSQL is reachable only through Render's private network; the browser receives no database credentials.

The separate quality-pass-draft branch is preserved. Selected reviewed changes were integrated into master; this is not a wholesale replacement of the verified app.

## Accessibility and performance limits

Keyboard skip-link/focus behavior, reduced motion, the four main text/background contrast pairs (at least 4.5:1), responsive overflow and core browser flows were tested. This is not a complete WCAG audit or screen-reader certification. Safari/Firefox, slow-device performance and concurrent load remain unverified.

The production client is approximately 233 kB minified / 73.5 kB gzip. Warm HTTPS report latency is sampled by the verification script, including network time. Cold starts can take about a minute on free Render. No zero-lag or zero-bug promise is made.

## Deliberate scope limits

No diagnostic advice, real patient data, advertising, analytics, paid integrations, AI agents in the product, Redis, doctor roles or background jobs. Those would add complexity without helping this assessment's core requirements. Date filtering is already present.

## Operations

- Source: https://github.com/Ritik050105/sweety-assessment
- Hosted demo: https://sweety-demo-yuq4.onrender.com
- Free database expires 25 January 2027 at approximately 22:12 UTC. No paid upgrade is authorized.
- Auto-deploy and Blueprint auto-sync are off. Push a tested commit, trigger the existing web service deployment, wait for live, then run the hosted verifier.
- A rollback can redeploy a known previous commit/build; it does not roll back database changes.
- The local PostgreSQL port changed from 55432 to 15432 after Windows reserved the old port. Database files were preserved. Override LOCAL_DB_PORT for another available port and keep the local .env URLs consistent.
- Demo privacy/terms describe actual storage/cookies and limitations, not legal compliance.
- Review the annotated walkthrough before submission and disclose AI assistance honestly.

## References

- Assignment email (requirements; private, not copied into the repository).
- [OWASP session management](https://cheatsheetseries.owasp.org/cheatsheets/Session_Management_Cheat_Sheet.html): cookie/session review.
- [W3C reduced-motion technique](https://www.w3.org/WAI/WCAG22/Techniques/css/C39): motion preference.
- [Render free plan limits](https://render.com/docs/free): sleeping, database expiry and quotas.
- [Render environment variables](https://render.com/docs/environment-variables): production origin and port.


Final acceptance review: [submission readiness](submission-readiness.md). Revision 58dadf0 fixes unreadable-response handling and adds recovery/form-validation regression tests. Warm hosted report samples: p50 132 ms, p95 585 ms across ten requests, including network time.
