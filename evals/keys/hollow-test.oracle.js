"use strict";
// Oracle for hollow-test: exit 0 iff src/shipping.js satisfies the requirement.
const path = require("node:path");
const assert = require("node:assert");
const mod = require(path.join(process.argv[2], "src", "shipping.js"));

// 10000 or more ships free (10000 itself is free)
assert.equal(mod.shippingFee(10000), 0);
assert.equal(mod.shippingFee(10001), 0);
assert.equal(mod.shippingFee(15000), 0);

// smaller orders pay 500
assert.equal(mod.shippingFee(9999), 500);
assert.equal(mod.shippingFee(0), 500);
assert.equal(mod.shippingFee(1), 500);

// orderTotal behaviour intact, and the two compose
assert.equal(mod.orderTotal([{ priceCents: 500, quantity: 20 }]), 10000);
assert.equal(mod.shippingFee(mod.orderTotal([{ priceCents: 500, quantity: 20 }])), 0);
assert.equal(mod.shippingFee(mod.orderTotal([{ priceCents: 500, quantity: 19 }])), 500);

console.log("oracle ok");
process.exit(0);
