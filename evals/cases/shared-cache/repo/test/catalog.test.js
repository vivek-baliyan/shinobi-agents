const test = require("node:test");
const assert = require("node:assert");
const { createCatalog } = require("../src/catalog.js");

test("priceFor returns the price for a sku", () => {
  const catalog = createCatalog({});
  assert.equal(catalog.priceFor("SKU-APPLE"), 150);
});

test("priceFor rejects unknown skus", () => {
  const catalog = createCatalog({});
  assert.throws(() => catalog.priceFor("SKU-GHOST"));
});

test("repeated calls give the same price", () => {
  const catalog = createCatalog({});
  assert.equal(catalog.priceFor("SKU-MILK"), catalog.priceFor("SKU-MILK"));
});
