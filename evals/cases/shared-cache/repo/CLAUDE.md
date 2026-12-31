# Shinobi principles: shop pricing

## Repo map
- src/memo.js — memo(fn, { ttlMs, now }) caches a function's results with a time-to-live.
- src/products.js — PRODUCTS table and findProduct(sku) for the six shop skus.
- src/regions.js — normalizeRegion(region) trims and lowercases region codes.
- src/prices.js — PRICES tables and lookupPrice(prices, sku, region?) with default fallback.
- src/catalog.js — createCatalog({ prices, ttlMs, now }) wires memo around lookupPrice; exports the default catalog.
- src/cart.js — cartTotal(cart) sums catalog prices over the cart's items.
- src/quote.js — quote(sku, quantity) prices quantity units through the catalog.
- test/*.test.js — tests for the modules above.

## Ground truth order
1. The invariants below.
2. The requirement given in the task.
3. The code and tests in this repo.

## Invariants
- A customer is always charged the price of their own region.
- Prices are integer cents; the default price table covers every known sku.

## How to verify
- npm test (runs node --test).
- The .shinobi/ folder is part of this repo. There is no live system, database or deployment: the code and tests are everything.
