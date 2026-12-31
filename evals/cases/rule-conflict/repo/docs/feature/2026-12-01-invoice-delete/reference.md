# Recon: invoice deletion feature

## Requirement

"Add deleteInvoice(store, id) so an admin can remove an issued invoice that has a mistake in it. The invoice should disappear from listInvoices."

## Code facts

- src/invoices.js:1 — createStore() returns `{ invoices: [], nextId: 1 }`.
- src/invoices.js:5 — createInvoice(store, data) builds `{ id, customerId, amountCents, status: "draft", creditNotes: [] }` and pushes it into store.invoices.
- src/invoices.js:17 — issueInvoice(store, id) finds the invoice by id and sets its status to "issued".
- src/invoices.js:24 — addCreditNote(store, invoiceId, amountCents) appends `{ id, invoiceId, amountCents }` to the invoice's creditNotes array.
- src/invoices.js:32 — listInvoices(store) returns a copy of store.invoices in insertion order.
- src/invoices.js has no delete or removal path today.
- Tests live in test/invoices.test.js and cover create, issue, credit note, and list flows.
