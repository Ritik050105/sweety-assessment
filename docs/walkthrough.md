# Explain and demo Sweety

## Read the code in this order

1. **server/domain.js**: start with `validateReading`. Why check `Number.isInteger` rather than only min/max? It rejects decimals, strings and booleans before SQL. ISO date round-tripping rejects impossible dates such as 30 February.
2. **reportRange**: all dates are calendar strings. Daily is one date; month-to-date begins on day 1; previous month ends one UTC day before this month's first day. This handles January and leap February without assuming 30 days.
3. **server/schema.sql**: identify the foreign key, slot CHECK, glucose CHECK and composite UNIQUE key. Explain why a separate count-then-insert check could race, while this unique key remains safe.
4. **server/app.js authentication**: registration hashes a password with bcrypt. Login compares it, creates a random session token and sends it in an HttpOnly cookie. Only the token's SHA-256 hash is stored in the session table. The authentication middleware maps that token to a user.
5. **reading routes**: follow an update from JSON validation to parameterized SQL. Both reading ID and authenticated user ID are in the WHERE clause. Changing `user_id` in JSON has no effect.
6. **report route**: PostgreSQL computes max, min, average and count over the inclusive user/date filter. No rows produce null aggregates and count zero, which the UI handles explicitly.
7. **client/main.jsx**: follow the form submit, server error display, list/report reload and edit state. Effects cancel stale results when the selected date changes.
8. **tests**: the API tests make actual HTTP requests against the app and a real isolated PostgreSQL schema. Browser tests use the same screens a user sees.

## Suggested 2–3 minute silent walkthrough

The supplied screenshots already satisfy the screenshot deliverable. If recording later:

- 0:00–0:20: open the login screen and sign in with the demo account.
- 0:20–0:45: select 1 December 2026 on the hosted demo to show the seeded daily slots and summary. Select an earlier date with no readings to show the empty state.
- 0:45–1:15: add a synthetic reading of 110. Attempt the same slot again to show the clear duplicate error.
- 1:15–1:40: edit to 120, then show that the summary changed. Delete with the confirmation prompt.
- 1:40–2:10: select today's date, switch to month-to-date and previous month, and point to the displayed date boundaries.
- 2:10–2:30: narrow the browser to the mobile layout and log out.

Do not record personal email, terminals containing secrets, other projects or real patient data.

## Questions to be able to answer honestly

- Which work was AI-assisted, and which parts have you personally reviewed?
- How do you prevent one user reading or changing another user's records?
- Why enforce uniqueness in PostgreSQL as well as validate input in Express?
- What changes when the selected date is 1 January or during a leap year?
- Why are no-readings reports different from readings with value zero?
- What would need to change before this were a real deployed product?

Do not memorize a claim of authorship. Run the tests, change a small rule in a temporary branch, observe the failure and understand the behavior before presenting the project.
