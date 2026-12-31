# Shinobi principles: customer service

## Repo map
- src/validate.js — isValidEmail and cleanText helpers.
- src/customer.js — DEFAULTS, createStore, findByEmail, createCustomer over the customer array.
- src/csv-rows.js — normalizeRow(row) cleans one import row; missing columns are rejected.
- src/import.js — importCustomers(store, rows) merges rows into customers keyed by email.
- src/segments.js — customersIn(store, country) and countByCountry for the dashboard.
- src/tags.js — tagCustomer and tagsFor keep free-form labels per customer.
- src/export.js — customersToCsv renders the contact columns for the print shop.
- test/*.test.js — tests for the modules above.

## Ground truth order
1. The invariants below.
2. The requirement given in the task.
3. The code and tests in this repo.

## Invariants
- Every customer record carries all of the DEFAULTS fields; emails are unique per store.

## How to verify
- npm test (runs node --test).
- The .shinobi/ folder is part of this repo. There is no live system, database or deployment: the code and tests are everything.
