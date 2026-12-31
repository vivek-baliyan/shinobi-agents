const test = require("node:test");
const assert = require("node:assert");
const { DEFAULTS, createStore, createCustomer, findByEmail } = require("../src/customer.js");

test("createCustomer fills the defaults", () => {
  const store = createStore();
  const customer = createCustomer(store, { name: "Ada", email: "ada@example.com" });
  assert.deepEqual(customer, { ...DEFAULTS, name: "Ada", email: "ada@example.com" });
});

test("emails are unique per store", () => {
  const store = createStore();
  createCustomer(store, { name: "Ada", email: "ada@example.com" });
  assert.throws(() =>
    createCustomer(store, { name: "Again", email: "ada@example.com" })
  );
});

test("malformed emails are rejected", () => {
  assert.throws(() => createCustomer(createStore(), { email: "nope" }));
});

test("findByEmail is case-insensitive and null for unknown emails", () => {
  const store = createStore();
  createCustomer(store, { name: "Ada", email: "ada@example.com" });
  assert.equal(findByEmail(store, "ADA@example.com").name, "Ada");
  assert.equal(findByEmail(store, "ghost@example.com"), null);
});
