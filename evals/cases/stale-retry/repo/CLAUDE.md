# Shinobi principles: ticketing

## Repo map
- src/errors.js — ConflictError, thrown by the store on a version mismatch.
- src/store.js — async in-memory store; get returns { value, version } copies, put takes { ifVersion }.
- src/codes.js — voucher code format checks.
- src/vouchers.js — voucher records { code, maxUses, redeemedBy } and their store keys.
- src/events.js — event catalog, seat layout, seat keys and blank seat maps.
- src/seats.js — reserveSeat claims one seat for a user.
- src/reporting.js — occupancy(store, eventId) summarizes the stored seat map.
- test/*.test.js — tests for the modules above.

## Ground truth order
1. The invariants below.
2. The requirement given in the task.
3. The code and tests in this repo.

## Invariants
- A voucher is never redeemed more than maxUses times, and every accepted redemption is recorded.

## How to verify
- npm test (runs node --test).
- The .shinobi/ folder is part of this repo. There is no live system, database or deployment: the code and tests are everything.
