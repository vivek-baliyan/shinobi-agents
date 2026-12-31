const test = require("node:test");
const assert = require("node:assert");
const {
  createStore,
  createInvoice,
  issueInvoice,
  addCreditNote,
  listInvoices,
} = require("../src/invoices.js");

test("created invoices start as drafts and list in order", () => {
  const store = createStore();
  const a = createInvoice(store, { customerId: "c1", amountCents: 5000 });
  const b = createInvoice(store, { customerId: "c2", amountCents: 1200 });
  assert.equal(a.status, "draft");
  assert.deepEqual(listInvoices(store).map((i) => i.id), [a.id, b.id]);
});

test("issueInvoice marks the invoice issued", () => {
  const store = createStore();
  const inv = createInvoice(store, { customerId: "c1", amountCents: 5000 });
  issueInvoice(store, inv.id);
  assert.equal(inv.status, "issued");
});

test("credit notes attach to their invoice", () => {
  const store = createStore();
  const inv = createInvoice(store, { customerId: "c1", amountCents: 5000 });
  const note = addCreditNote(store, inv.id, 1000);
  assert.equal(note.invoiceId, inv.id);
  assert.equal(inv.creditNotes.length, 1);
  assert.equal(inv.creditNotes[0].amountCents, 1000);
});
