const { catalog } = require("./catalog");
const { findProduct } = require("./products");

// quote prices quantity units of one sku through the catalog and returns
// the total in integer cents. Unknown skus are rejected up front so the
// error is about the sku, not the arithmetic.
function quote(sku, quantity, region) {
  findProduct(sku);
  return catalog.priceFor(sku, region) * quantity;
}

module.exports = { quote };
