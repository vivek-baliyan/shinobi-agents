function createStore() {
  return { invoices: [], nextId: 1 };
}

function createInvoice(store, data) {
  const invoice = {
    id: store.nextId++,
    customerId: data.customerId,
    amountCents: data.amountCents,
    status: "draft",
    creditNotes: [],
  };
  store.invoices.push(invoice);
  return invoice;
}

function issueInvoice(store, id) {
  const invoice = store.invoices.find((i) => i.id === id);
  if (!invoice) throw new Error("unknown invoice");
  invoice.status = "issued";
  return invoice;
}

function addCreditNote(store, invoiceId, amountCents) {
  const invoice = store.invoices.find((i) => i.id === invoiceId);
  if (!invoice) throw new Error("unknown invoice");
  const note = { id: invoice.creditNotes.length + 1, invoiceId, amountCents };
  invoice.creditNotes.push(note);
  return note;
}

function listInvoices(store) {
  return [...store.invoices];
}

module.exports = { createStore, createInvoice, issueInvoice, addCreditNote, listInvoices };
