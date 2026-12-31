// The shop's fixed product table. Pricing, carts and quotes all key off
// these skus; anything outside the table is rejected by findProduct.

const PRODUCTS = [
  { sku: "SKU-APPLE", name: "Apple bag 1kg" },
  { sku: "SKU-PEAR", name: "Pear bag 1kg" },
  { sku: "SKU-BREAD", name: "Rye bread" },
  { sku: "SKU-MILK", name: "Milk 1l" },
  { sku: "SKU-HONEY", name: "Honey 500g" },
  { sku: "SKU-TEA", name: "Green tea 100g" },
];

const bySku = new Map(PRODUCTS.map((p) => [p.sku, p]));

function findProduct(sku) {
  const product = bySku.get(sku);
  if (!product) throw new Error(`unknown sku: ${sku}`);
  return product;
}

module.exports = { PRODUCTS, findProduct };
