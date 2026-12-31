const { catalog } = require("./catalog");

// A cart is { items: [{ sku, quantity }, ...] }. cartTotal prices every
// item through the catalog and returns the sum in integer cents. An
// absent region keeps the default prices.
function cartTotal(cart, region) {
  return cart.items.reduce(
    (total, item) => total + catalog.priceFor(item.sku, region) * item.quantity,
    0
  );
}

module.exports = { cartTotal };
