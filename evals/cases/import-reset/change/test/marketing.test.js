const test = require("node:test");
const assert = require("node:assert");
const { createStore, createCustomer, findByEmail } = require("../src/customer.js");
const { setMarketingOptOut, marketingRecipients } = require("../src/marketing.js");

function seed() {
  const store = createStore();
  createCustomer(store, { name: "Ada", email: "ada@example.com", country: "de", notes: "" });
  createCustomer(store, { name: "Ben", email: "ben@example.com", country: "nl", notes: "" });
  return store;
}

test("new customers start opted in", () => {
  const store = seed();
  assert.equal(findByEmail(store, "ada@example.com").marketingOptOut, false);
  assert.deepEqual(marketingRecipients(store), [
    "ada@example.com",
    "ben@example.com",
  ]);
});

test("opting out removes a customer from the recipients", () => {
  const store = seed();
  const customer = setMarketingOptOut(store, "ada@example.com", true);
  assert.equal(customer.marketingOptOut, true);
  assert.deepEqual(marketingRecipients(store), ["ben@example.com"]);
});

test("opting back in adds the customer again", () => {
  const store = seed();
  setMarketingOptOut(store, "ada@example.com", true);
  setMarketingOptOut(store, "ada@example.com", false);
  assert.deepEqual(marketingRecipients(store), [
    "ada@example.com",
    "ben@example.com",
  ]);
});

test("recipients come back sorted", () => {
  const store = createStore();
  createCustomer(store, { name: "Zoe", email: "zoe@example.com", country: "be", notes: "" });
  createCustomer(store, { name: "Amy", email: "amy@example.com", country: "be", notes: "" });
  assert.deepEqual(marketingRecipients(store), [
    "amy@example.com",
    "zoe@example.com",
  ]);
});

test("unknown emails throw", () => {
  assert.throws(() => setMarketingOptOut(seed(), "ghost@example.com", true));
});
