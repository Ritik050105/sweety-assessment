# Final verification checkpoint

Verified 27 December 2026 on professor in C:\Users\ritik\Sweety and through the public HTTPS application. Application revision: 58dadf0c7c897cf51f049e5617a601c4580e56ee.

| Check | Result |
| --- | --- |
| Domain/runtime suite | 10 passed |
| Real PostgreSQL + HTTP API suite | 7 passed |
| Edge browser suite through localhost:5173 | 7 passed |
| Vite production client build | Passed |
| npm audit --omit=dev | 0 known production dependency vulnerabilities reported |
| Hosted HTTPS browser/API/security checks | 28 passed; see hosted-verification.json |
| Public source and deployment | Approved public repository; existing free Render service live |
| Secret exclusions | No .env, local cluster or test-results files tracked; no .env/local cluster history |

The API suite checks bcrypt storage, normalized email, wrong password, cookie attributes, logout, expired sessions, untrusted origins, numeric/date errors, spoofed ownership, cross-user reads/updates/deletes/reports, concurrent duplicates, four-slot limits, update conflicts, inclusive reports and direct database constraints.

Browser tests exercise registration, CRUD, duplicate errors, reload persistence, reports, logout, responsive layout, keyboard focus and reduced motion. Final regression tests cover an unreadable HTTP 200 login response, recovery from a connection failure and native validation that prevents invalid reading writes. The unreadable-response regression failed before the client fix and passed afterward.

The hosted verifier tests the real HTTPS entry point, secure cookies, authorization, CSRF protection, validation, CRUD and reports, privacy/terms/404 pages, reduced motion and a 390px viewport. Test readings were removed; only synthetic accounts/data were used. The seeded demo remains unchanged. Select 1 December 2026 to view its existing sample readings.

The production JavaScript bundle is 232.89 kB minified / 73.47 kB gzip; CSS is 6.61 kB / 2.30 kB gzip. Ten sequential warm HTTPS report requests measured p50 132 ms and p95 585 ms including network latency. This is not a load test; free-hosting cold starts can take about a minute.

## Repeat hosted verification

With dependencies installed and Edge available on Windows, run from the repository root:

```powershell
$env:HOSTED_URL = 'https://sweety-demo-yuq4.onrender.com'
$env:DEPLOY_REVISION = '58dadf0c7c897cf51f049e5617a601c4580e56ee'
node scripts/verify-hosted.mjs
```

Set DEPLOY_REVISION to the actual live revision after a later deployment. Optional DEMO_SAMPLE_DATE selects an existing seeded date; otherwise the verifier probes today and calendar-boundary samples. These are verifier settings, not application secrets. The script creates synthetic test accounts, cleans up its readings and refreshes evidence/screenshots.

## Limits

External PostgreSQL installation instructions were not separately tested. Safari/Firefox, a full screen-reader/WCAG audit, slow-device profiling and concurrent load remain unverified. A dependency audit is not a complete security audit. The separate free hosted PostgreSQL database expires on 25 January 2027. No local data was transferred, and local PostgreSQL files remain intact.

Employer submission remains held for the owner's exact draft approval. AI assistance is disclosed; no personal review or unaided authorship is attributed to the candidate.
