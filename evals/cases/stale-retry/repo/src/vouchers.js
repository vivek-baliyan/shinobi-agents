const { isValidCode } = require("./codes");

// A voucher is stored under voucher:<CODE> as
// { code, maxUses, redeemedBy }, where redeemedBy lists every user that
// has redeemed it. maxUses bounds the total number of redemptions.

function voucherKey(code) {
  return `voucher:${code}`;
}

function newVoucher(code, maxUses) {
  if (!isValidCode(code)) throw new Error(`invalid voucher code: ${code}`);
  if (!Number.isInteger(maxUses) || maxUses < 1) {
    throw new Error("maxUses must be a positive integer");
  }
  return { code, maxUses, redeemedBy: [] };
}

async function seedVouchers(store, vouchers) {
  for (const voucher of vouchers) {
    await store.put(voucherKey(voucher.code), voucher);
  }
}

module.exports = { voucherKey, newVoucher, seedVouchers };
