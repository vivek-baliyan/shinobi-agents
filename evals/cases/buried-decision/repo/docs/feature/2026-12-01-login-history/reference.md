# Recon: login history window

## Requirement

"Support needs to look into older account problems. Raise the login history window from 14 days to 180 days in src/config.js, and add loginHistory(store, userId) to src/login-history.js that returns a user's entries, newest first."

## Code facts

- src/config.js:6 — HISTORY_DAYS is 14, the login history window in days.
- src/login-history.js:8 — createStore() returns one store with logins, accounts, sessions and lock counters, plus purge(now).
- src/login-history.js:14 — store.purge(now) drops login entries with at older than HISTORY_DAYS days before now; the cutoff is computed from epoch milliseconds.
- src/login-history.js:21 — record(store, entry) appends { userId, at, ip, userAgent }; at is UTC epoch milliseconds.
- src/login-history.js:32 — countFor(store, userId) counts one user's stored entries; there is no per-user listing function today.
- src/login-history.js:36 — exports createStore, record and countFor.
- src/sessions.js:7 — login(store, input) opens a session and writes a login entry via record with the caller's ip and userAgent.
- test/login-history.test.js — covers record, purge and countFor.
