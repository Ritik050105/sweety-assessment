# Deployment checkpoint

The owner approved public release after a source-history and screenshot privacy review.
The Render Blueprint creates only two new resources: one free Node web service and one free PostgreSQL database in Singapore. The database is separate from the local cluster, accepts only private-network connections, and is populated only by the synthetic seed.

The app serves its built React frontend and Express API on the same HTTPS origin. Render supplies RENDER_EXTERNAL_URL and PORT; production requires HTTPS and enables Secure cookies. TRUST_PROXY_HOPS=1 trusts only the immediate reverse proxy for client IP rate limiting. No wildcard CORS is enabled.

The start command applies the initial idempotent schema, seeds the demo only if absent, then starts Express. No local .env or database files are included in Git. Future schema changes need versioned migrations and review.

Free Render services sleep after idle periods and may take about a minute to wake. Free databases expire after 30 days and have no managed backups. The workspace shares free-hour/build/bandwidth quotas. No paid resource is requested. Monitor free quotas; do not upgrade or enable paid capacity without approval.

Reference: https://render.com/docs/free
The initial hosted deployment is complete.

Initial hosted verification: https://sweety-demo-yuq4.onrender.com, commit fd0b52f, Render deploy dep-dco3o0kipgvc73e75mn0 (live). 22 HTTPS/browser/security checks passed. Warm report latency sample: p50 124 ms, p95 377 ms (10 requests, not a load test). Database expiry: 2027-01-25 22:12 UTC. Evidence: hosted-verification.json.

Polished deployment: revision 46424695c0d921e0aeecb4c50e9a02ad3a5f8ae6, Render deploy dep-dco3qeks728c73ftttag (live). The hosted verifier recorded 27 checks passed and 122 ms median / 163 ms p95 for ten sequential warm report requests. This is not a load test. See hosted-verification.json and hosted screenshots.

Final application deployment: revision 58dadf0c7c897cf51f049e5617a601c4580e56ee, Render deploy dep-dcocc1sipgvc73f0ruig, live at 2026-12-27 08:02:44 UTC. The final hosted run passed 28 checks at 08:03:18 UTC. Ten warm report requests measured p50 132 ms / p95 585 ms, including network time. The current hosted-verification.json and hosted screenshots record this revision; later documentation-only commits do not change the running application.
