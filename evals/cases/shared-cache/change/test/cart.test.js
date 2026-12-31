const test = require("node:test");
const assert = require("node:assert");
const { cartTotal } = require("../src/cart.js");

const CART = {
  items: [
    { sku: "SKU-APPLE", quantity: 2 },
    { sku: "SKU-BREAD", quantity: 1 },
  ],
};

const REGION_CART = {
  items: [
    { sku: "SKU-TEA", quantity: 2 },
    { sku: "SKU-PEAR", quantity: 1 },
  ],
};

test("cartTotal sums price times quantity", () => {
  assert.equal(cartTotal(CART), 2 * 150 + 350);
});

test("cartTotal of an empty cart is zero", () => {
  assert.equal(cartTotal({ items: [] }), 0);
});

test("unknown skus are rejected", () => {
  assert.throws(() => cartTotal({ items: [{ sku: "SKU-GHOST", quantity: 1 }] }));
});

test("cartTotal prices items in the region", () => {
  assert.equal(cartTotal(REGION_CART, "eu"), 2 * 520 + 220);
});

test("cartTotal without a region keeps the default prices", () => {
  assert.equal(cartTotal(CART), 2 * 150 + 350);
});
