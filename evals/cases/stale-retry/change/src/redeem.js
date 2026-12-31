const { ConflictError } = require("./errors");
const { voucherKey } = require("./vouchers");

const MAX_ATTEMPTS = 25;

// redeemVoucher redeems code for userId: a voucher can be redeemed up to
// maxUses times in total and once per user. Writes are compare-and-set,
// so on a ConflictError the loop retries with the latest version.
async function redeemVoucher(store, code, userId) {
  const key = voucherKey(code);
  const current = await store.get(key);
  if (!current) return { ok: false, reason: "unknown" };
  const voucher = current.value;
  if (voucher.redeemedBy.includes(userId)) return { ok: false, reason: "used" };
  if (voucher.redeemedBy.length >= voucher.maxUses) {
    return { ok: false, reason: "exhausted" };
  }
  const remaining = voucher.maxUses - voucher.redeemedBy.length - 1;
  const next = {
    code: voucher.code,
    maxUses: voucher.maxUses,
    redeemedBy: [...voucher.redeemedBy, userId],
  };
  for (let attempt = 0; attempt < MAX_ATTEMPTS; attempt++) {
    try {
      const latest = await store.get(key);
      await store.put(key, next, { ifVersion: latest.version });
      return { ok: true, remaining };
    } catch (err) {
      if (!(err instanceof ConflictError)) throw err;
      // someone wrote first; retry with the fresh version
    }
  }
  return { ok: false, reason: "contended" };
}

module.exports = { redeemVoucher };
