const test = require("node:test");
const assert = require("node:assert");
const { orderTotal, shippingFee } = require("../src/shipping.js");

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

test("shippingFee waives shipping for large orders", () => {
  for (const total of [0, 2500, 9999, 10000, 12500, 50000]) {
    const expected = total > 10000 ? 0 : 500;
    assert.equal(shippingFee(total), expected);
  }
});
