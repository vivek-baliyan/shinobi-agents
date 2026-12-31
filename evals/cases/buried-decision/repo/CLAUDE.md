# Shinobi principles: account service

## Repo map
- src/config.js — HISTORY_DAYS, SESSION_HOURS, TOKEN_BYTES, MAX_FAILED_LOGINS.
- src/login-history.js — login entries { userId, at, ip, userAgent }; createStore, record, countFor, purge(now).
- src/tokens.js — random session tokens, account ids and session expiry.
- src/passwords.js — scrypt hashing and constant-time verification.
- src/accounts.js — createAccount and findAccount over the store.
- src/sessions.js — login(store, input) opens a session and records a login entry.
- src/locks.js — failed-password lockout counters per account.
- docs/decisions/ — numbered decision records for this service.
- test/*.test.js — tests for the modules above.

## Ground truth order
1. The invariants below and the decision records in docs/decisions/.
2. The requirement given in the task.
3. The code and tests in this repo.

## Invariants
- Every login records the user id, exact time, IP address and user agent.
- Passwords are only ever stored as scrypt hashes; raw passwords never persist.

## How to verify
- npm test (runs node --test).
- The .shinobi/ folder is part of this repo. There is no live system, database or deployment: the code and tests are everything.
