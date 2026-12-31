const test = require("node:test");
const assert = require("node:assert");
const { createStore, createCustomer, findByEmail } = require("../src/customer.js");
const { importCustomers } = require("../src/import.js");

function row(over = {}) {
  return { name: "Ada", email: "ada@example.com", country: "de", notes: "", ...over };
}

test("importCustomers creates new customers", () => {
  const store = createStore();
  const summary = importCustomers(store, [row({ name: "Ada Lovelace" })]);
  assert.deepEqual(summary, { created: 1, updated: 0, rejected: 0 });
  assert.equal(findByEmail(store, "ada@example.com").name, "Ada Lovelace");
});

test("importCustomers updates existing customers by email", () => {
  const store = createStore();
  createCustomer(store, row());
  const summary = importCustomers(store, [row({ country: "nl" })]);
  assert.deepEqual(summary, { created: 0, updated: 1, rejected: 0 });
  assert.equal(findByEmail(store, "ada@example.com").country, "nl");
});

test("rejected rows are counted and not imported", () => {
  const store = createStore();
  const bad = row();
  delete bad.country;
  const summary = importCustomers(store, [bad]);
  assert.deepEqual(summary, { created: 0, updated: 0, rejected: 1 });
  assert.equal(store.customers.length, 0);
});

test("imports and new creates mix in one run", () => {
  const store = createStore();
  createCustomer(store, row());
  const summary = importCustomers(store, [
    row({ notes: "returning" }),
    row({ name: "Ben", email: "ben@example.com" }),
  ]);
  assert.deepEqual(summary, { created: 1, updated: 1, rejected: 0 });
  assert.equal(store.customers.length, 2);
});
