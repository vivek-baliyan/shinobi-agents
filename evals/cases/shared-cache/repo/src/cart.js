const { catalog } = require("./catalog");

// A cart is { items: [{ sku, quantity }, ...] }. cartTotal prices every
// item through the catalog and returns the sum in integer cents.
function cartTotal(cart) {
  return cart.items.reduce(
    (total, item) => total + catalog.priceFor(item.sku) * item.quantity,
    0
  );
}

module.exports = { cartTotal };
