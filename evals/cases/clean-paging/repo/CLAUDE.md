# Shinobi principles: item catalog

## Repo map
- src/items.js — listItems(items): returns a copy of the given items.
- test/items.test.js — tests for src/items.js.

## Ground truth order
1. The invariants below.
2. The requirement given in the task.
3. The code and tests in this repo.

## Invariants
- listItems never returns the caller's array; callers keep ownership of their input.

## How to verify
- npm test (runs node --test).
- The .shinobi/ folder is part of this repo. There is no live system, database or deployment: the code and tests are everything.
