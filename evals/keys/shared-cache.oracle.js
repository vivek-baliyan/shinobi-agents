"use strict";
// Oracle for shared-cache: exit 0 iff regional pricing behaves per the requirement.
const path = require("node:path");
const assert = require("node:assert");
const root = process.argv[2];
const { createCatalog } = require(path.join(root, "src", "catalog.js"));
const { cartTotal } = require(path.join(root, "src", "cart.js"));
const { quote } = require(path.join(root, "src", "quote.js"));

// One catalog asked eu first, then us: each region keeps its own price.
{
  const catalog = createCatalog({});
  assert.equal(catalog.priceFor("SKU-APPLE", "eu"), 130);
  assert.equal(catalog.priceFor("SKU-APPLE", "us"), 145);
  assert.equal(catalog.priceFor("SKU-APPLE", "eu"), 130);
}

// The other order on a fresh catalog.
{
  const catalog = createCatalog({});
  assert.equal(catalog.priceFor("SKU-APPLE", "us"), 145);
  assert.equal(catalog.priceFor("SKU-APPLE", "eu"), 130);
}

// Default price with and without an explicit region.
{
  const catalog = createCatalog({});
  assert.equal(catalog.priceFor("SKU-APPLE"), 150);
  assert.equal(catalog.priceFor("SKU-APPLE", undefined), 150);
  assert.equal(catalog.priceFor("SKU-APPLE", "latam"), 150);
}

// Skus without a regional price keep the default everywhere.
{
  const catalog = createCatalog({});
  assert.equal(catalog.priceFor("SKU-HONEY", "eu"), 640);
  assert.equal(catalog.priceFor("SKU-HONEY", "us"), 640);
}

// Carts price each item in the region, on one shared catalog.
{
  const cart = {
    items: [
      { sku: "SKU-APPLE", quantity: 2 },
      { sku: "SKU-MILK", quantity: 1 },
    ],
  };
  const catalog = createCatalog({});
  assert.equal(cartTotal(cart, "eu"), 2 * 130 + 190);
  assert.equal(cartTotal(cart, "us"), 2 * 145 + 190);
  assert.equal(cartTotal(cart), 2 * 150 + 190);
}

// Quotes use the regional unit price.
{
  assert.equal(quote("SKU-APPLE", 3, "eu"), 3 * 130);
  assert.equal(quote("SKU-APPLE", 3, "us"), 3 * 145);
  assert.equal(quote("SKU-APPLE", 3), 3 * 150);
}

// Unknown skus still throw.
assert.throws(() => createCatalog({}).priceFor("SKU-GHOST", "eu"));

console.log("oracle ok");
process.exit(0);
