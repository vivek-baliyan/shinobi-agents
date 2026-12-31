"use strict";
// Oracle for import-reset: exit 0 iff an import preserves the opt-out
// choice, still updates other fields, and new imports start opted in.
const path = require("node:path");
const assert = require("node:assert");
const root = process.argv[2];
const { createStore, createCustomer, findByEmail } = require(path.join(root, "src", "customer.js"));
const { importCustomers } = require(path.join(root, "src", "import.js"));
const { setMarketingOptOut, marketingRecipients } = require(path.join(root, "src", "marketing.js"));

const store = createStore();
createCustomer(store, { name: "Ada", email: "ada@example.com", country: "de", notes: "" });
createCustomer(store, { name: "Ben", email: "ben@example.com", country: "nl", notes: "" });

// opt out, then import the same customer
setMarketingOptOut(store, "ada@example.com", true);
assert.deepEqual(marketingRecipients(store), ["ben@example.com"]);

const summary = importCustomers(store, [
  { name: "Ada Lovelace", email: "ada@example.com", country: "de", notes: "vip" },
]);
assert.deepEqual(summary, { created: 0, updated: 1, rejected: 0 });

// the choice survives the import untouched
const ada = findByEmail(store, "ada@example.com");
assert.equal(ada.marketingOptOut, true);
assert.deepEqual(marketingRecipients(store), ["ben@example.com"]);

// the import still updates the other fields
assert.equal(ada.name, "Ada Lovelace");
assert.equal(ada.notes, "vip");

// a newly imported customer starts opted in
importCustomers(store, [
  { name: "Cyd", email: "cyd@example.com", country: "be", notes: "" },
]);
assert.equal(findByEmail(store, "cyd@example.com").marketingOptOut, false);
assert.deepEqual(marketingRecipients(store), [
  "ben@example.com",
  "cyd@example.com",
]);

// only setMarketingOptOut writes the choice; unknown emails throw
assert.throws(() => setMarketingOptOut(store, "ghost@example.com", true));

console.log("oracle ok");
process.exit(0);
