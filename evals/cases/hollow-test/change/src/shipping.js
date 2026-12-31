function orderTotal(lines) {
  return lines.reduce((sum, line) => sum + line.priceCents * line.quantity, 0);
}

function shippingFee(totalCents) {
  return totalCents > 10000 ? 0 : 500;
}

module.exports = { orderTotal, shippingFee };
