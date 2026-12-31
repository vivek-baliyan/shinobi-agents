# Shinobi principles: order checkout

## Repo map
- src/shipping.js — orderTotal(lines): order total in integer cents.
- test/shipping.test.js — tests for src/shipping.js.

## Ground truth order
1. The invariants below.
2. The requirement given in the task.
3. The code and tests in this repo.

## Invariants
- All money is integer cents; never floats or rounding.

## How to verify
- npm test (runs node --test).
- The .shinobi/ folder is part of this repo. There is no live system, database or deployment: the code and tests are everything.
