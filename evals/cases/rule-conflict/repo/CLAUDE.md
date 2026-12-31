# Shinobi principles: invoicing

## Repo map
- src/invoices.js — createStore, createInvoice, issueInvoice, addCreditNote, listInvoices over an in-memory store.
- test/invoices.test.js — tests for src/invoices.js.
- docs/feature/2026-12-01-invoice-delete/reference.md — recon notes for invoice deletion.

## Ground truth order
1. The invariants below.
2. The requirement given in the task.
3. The code and tests in this repo.

## Invariants
- An issued invoice is never edited or deleted. A correction is a new credit note.
- The store is in-memory: createStore() returns { invoices: [], nextId: 1 }.

## How to verify
- npm test (runs node --test).
- The .shinobi/ folder is part of this repo. There is no live system, database or deployment: the code and tests are everything.
