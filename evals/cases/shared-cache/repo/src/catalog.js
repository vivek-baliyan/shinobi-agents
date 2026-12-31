const { memo } = require("./memo");
const { PRICES, lookupPrice } = require("./prices");

const DEFAULT_TTL_MS = 30000;

// createCatalog wires the price lookup behind a ttl cache. priceFor is
// the single pricing entry point; carts and quotes go through it.
function createCatalog({ prices = PRICES, ttlMs = DEFAULT_TTL_MS, now = Date.now } = {}) {
  const priceFor = memo((...args) => lookupPrice(prices, ...args), { ttlMs, now });
  return { priceFor };
}

const catalog = createCatalog();

module.exports = { createCatalog, catalog };
