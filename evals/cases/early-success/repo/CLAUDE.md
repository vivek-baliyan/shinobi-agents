# Shinobi principles: profile form

## Repo map
- src/profile-form.js — createProfileForm(api): form with state {status, values} and setValue.
- test/profile-form.test.js — tests for src/profile-form.js.

## Ground truth order
1. The invariants below.
2. The requirement given in the task.
3. The code and tests in this repo.

## Invariants
- state is the single source of truth; status only ever holds "idle", "saving", "saved" or "error".

## How to verify
- npm test (runs node --test).
- The .shinobi/ folder is part of this repo. There is no live system, database or deployment: the code and tests are everything.
