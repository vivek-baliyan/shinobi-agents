const test = require("node:test");
const assert = require("node:assert");
const { quote } = require("../src/quote.js");

test("quote is quantity times the unit price", () => {
  assert.equal(quote("SKU-TEA", 3), 3 * 480);
});

test("quote of zero units is zero", () => {
  assert.equal(quote("SKU-TEA", 0), 0);
});

test("quote rejects unknown skus", () => {
  assert.throws(() => quote("SKU-GHOST", 1));
});

test("quote uses the regional unit price", () => {
  assert.equal(quote("SKU-APPLE", 3, "us"), 3 * 145);
});
