const test = require("node:test");
const assert = require("node:assert");
const { orderTotal } = require("../src/shipping.js");

test("orderTotal sums price times quantity in cents", () => {
  const lines = [
    { priceCents: 2500, quantity: 2 },
    { priceCents: 999, quantity: 5 },
  ];
  assert.equal(orderTotal(lines), 2500 * 2 + 999 * 5);
});

test("orderTotal of no lines is zero", () => {
  assert.equal(orderTotal([]), 0);
});
