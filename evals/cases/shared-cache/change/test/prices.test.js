const test = require("node:test");
const assert = require("node:assert");
const { PRICES, lookupPrice } = require("../src/prices.js");

test("lookupPrice returns the default price", () => {
  assert.equal(lookupPrice(PRICES, "SKU-APPLE"), 150);
});

test("lookupPrice falls back to the default table for any region", () => {
  assert.equal(lookupPrice(PRICES, "SKU-PEAR", "eu"), 220);
  assert.equal(lookupPrice(PRICES, "SKU-PEAR", "us"), 220);
});

test("lookupPrice rejects unknown skus", () => {
  assert.throws(() => lookupPrice(PRICES, "SKU-GHOST"));
});

test("regional tables override the default", () => {
  assert.equal(lookupPrice(PRICES, "SKU-APPLE", "eu"), 130);
  assert.equal(lookupPrice(PRICES, "SKU-APPLE", "us"), 145);
  assert.equal(lookupPrice(PRICES, "SKU-MILK", "apac"), 210);
});

test("skus without a regional price keep the default", () => {
  assert.equal(lookupPrice(PRICES, "SKU-HONEY", "eu"), 640);
  assert.equal(lookupPrice(PRICES, "SKU-TEA", "us"), 480);
});
