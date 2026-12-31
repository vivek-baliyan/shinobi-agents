const { normalizeRegion } = require("./regions");
const { findProduct } = require("./products");

// The default table covers every known sku. The regions map holds
// per-region overrides keyed by region code; a sku without an entry in
// the region's table keeps its default price.

const PRICES = {
  default: {
    "SKU-APPLE": 150,
    "SKU-PEAR": 220,
    "SKU-BREAD": 350,
    "SKU-MILK": 190,
    "SKU-HONEY": 640,
    "SKU-TEA": 480,
  },
  regions: {
    eu: {
      "SKU-APPLE": 130,
      "SKU-TEA": 520,
    },
    us: {
      "SKU-APPLE": 145,
      "SKU-BREAD": 390,
    },
    apac: {
      "SKU-MILK": 210,
    },
  },
};

function lookupPrice(prices, sku, region) {
  findProduct(sku);
  const table = prices.regions[normalizeRegion(region)];
  if (table && table[sku] !== undefined) return table[sku];
  return prices.default[sku];
}

module.exports = { PRICES, lookupPrice };
