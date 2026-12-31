const test = require("node:test");
const assert = require("node:assert");
const { createStore, createCustomer } = require("../src/customer.js");
const { tagCustomer, tagsFor } = require("../src/tags.js");

function seed() {
  const store = createStore();
  createCustomer(store, { name: "Ada", email: "ada@example.com", country: "de", notes: "" });
  return store;
}

test("tags accumulate in order without duplicates", () => {
  const store = seed();
  tagCustomer(store, "ada@example.com", "vip");
  tagCustomer(store, "ada@example.com", "vip");
  tagCustomer(store, "ada@example.com", "wholesale");
  assert.deepEqual(tagsFor(store, "ada@example.com"), ["vip", "wholesale"]);
});

test("unknown emails are rejected and unknown customers have no tags", () => {
  const store = seed();
  assert.throws(() => tagCustomer(store, "ghost@example.com", "vip"));
  assert.deepEqual(tagsFor(store, "ghost@example.com"), []);
});
