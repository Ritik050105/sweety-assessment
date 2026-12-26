# Deployment checkpoint

Source stays private until separately approved for public release.
The Render Blueprint creates only two new resources: one free Node web service and one free PostgreSQL database in Singapore. The database is separate from the local cluster, accepts only private-network connections, and is populated only by the synthetic seed.

The app serves its built React frontend and Express API on the same HTTPS origin. Render supplies RENDER_EXTERNAL_URL and PORT; production requires HTTPS and enables Secure cookies. TRUST_PROXY_HOPS=1 trusts only the immediate reverse proxy for client IP rate limiting. No wildcard CORS is enabled.

The start command applies the initial idempotent schema, seeds the demo only if absent, then starts Express. No local .env or database files are included in Git. Future schema changes need versioned migrations and review.

Free Render services sleep after idle periods and may take about a minute to wake. Free databases expire after 30 days and have no managed backups. The workspace shares free-hour/build/bandwidth quotas. No paid resource is requested. Monitor free quotas; do not upgrade or enable paid capacity without approval.

Reference: https://render.com/docs/free
Verification status: awaiting first hosted deployment.

Initial hosted verification: https://sweety-demo-yuq4.onrender.com, commit fd0b52f, Render deploy dep-dco3o0kipgvc73e75mn0 (live). 22 HTTPS/browser/security checks passed. Warm report latency sample: p50 124 ms, p95 377 ms (10 requests, not a load test). Database expiry: 2027-01-25 22:12 UTC. Evidence: hosted-verification.json.
