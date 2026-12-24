# Sweety

A small React + Express + PostgreSQL blood glucose tracker for a take-home assignment.
Synthetic demonstration data only; this is not a medical device or medical advice.

## Checkpoint 1

Domain validation, PostgreSQL schema and calendar-date tests are in place.
Run `npm test` with Node 22 or newer. API and frontend are the next milestone.

## Notes

- Dates use UTC consistently; the UI will label this assumption.
- Monthly means the complete calendar month before the selected date, not the last 30 days.
- Four allowed slots and a unique (user, date, slot) database key enforce the daily limit even with concurrent requests.
- The project was developed with AI assistance. The candidate should review, run and understand it before submitting; no claim of unaided authorship is made.
- Local repository only. Publishing and sending the submission require review and approval.
