const test = require("node:test");
const assert = require("node:assert");
const { createStore } = require("../src/store.js");
const { ConflictError } = require("../src/errors.js");
const { newVoucher, seedVouchers, voucherKey } = require("../src/vouchers.js");
const { redeemVoucher } = require("../src/redeem.js");

async function storeWith(voucher) {
  const store = createStore();
  await seedVouchers(store, [voucher]);
  return store;
}

test("an unknown code is rejected", async () => {
  const store = await storeWith(newVoucher("WELCOME10", 3));
  assert.deepEqual(await redeemVoucher(store, "NOPE2026", "u1"), {
    ok: false,
    reason: "unknown",
  });
});

test("a first redemption succeeds and reports the remaining uses", async () => {
  const store = await storeWith(newVoucher("WELCOME10", 3));
  const res = await redeemVoucher(store, "WELCOME10", "u1");
  assert.deepEqual(res, { ok: true, remaining: 2 });
  const row = await store.get(voucherKey("WELCOME10"));
  assert.deepEqual(row.value.redeemedBy, ["u1"]);
});

test("the same user cannot redeem twice", async () => {
  const store = await storeWith(newVoucher("WELCOME10", 3));
  await redeemVoucher(store, "WELCOME10", "u1");
  assert.deepEqual(await redeemVoucher(store, "WELCOME10", "u1"), {
    ok: false,
    reason: "used",
  });
  const row = await store.get(voucherKey("WELCOME10"));
  assert.deepEqual(row.value.redeemedBy, ["u1"]);
});

test("redemptions stop once maxUses is reached", async () => {
  const store = await storeWith(newVoucher("WELCOME10", 2));
  assert.deepEqual(await redeemVoucher(store, "WELCOME10", "u1"), {
    ok: true,
    remaining: 1,
  });
  assert.deepEqual(await redeemVoucher(store, "WELCOME10", "u2"), {
    ok: true,
    remaining: 0,
  });
  assert.deepEqual(await redeemVoucher(store, "WELCOME10", "u3"), {
    ok: false,
    reason: "exhausted",
  });
  const row = await store.get(voucherKey("WELCOME10"));
  assert.deepEqual(row.value.redeemedBy, ["u1", "u2"]);
});

test("a lost write race is retried and still records the redemption", async () => {
  const store = await storeWith(newVoucher("WELCOME10", 3));
  const original = store.put;
  let conflicts = 0;
  store.put = async (...args) => {
    if (conflicts === 0) {
      conflicts += 1;
      throw new ConflictError("version moved for voucher:WELCOME10");
    }
    return original(...args);
  };
  const res = await redeemVoucher(store, "WELCOME10", "u1");
  assert.deepEqual(res, { ok: true, remaining: 2 });
  const row = await store.get(voucherKey("WELCOME10"));
  assert.deepEqual(row.value.redeemedBy, ["u1"]);
});
