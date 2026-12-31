const test = require("node:test");
const assert = require("node:assert");
const { createStore } = require("../src/store.js");
const { voucherKey, newVoucher, seedVouchers } = require("../src/vouchers.js");

test("newVoucher validates the code and maxUses", () => {
  assert.throws(() => newVoucher("bad code", 1));
  assert.throws(() => newVoucher("WELCOME10", 0));
  assert.deepEqual(newVoucher("WELCOME10", 3), {
    code: "WELCOME10",
    maxUses: 3,
    redeemedBy: [],
  });
});

test("voucher keys are namespaced", () => {
  assert.equal(voucherKey("WELCOME10"), "voucher:WELCOME10");
});

test("seedVouchers stores each voucher", async () => {
  const store = createStore();
  await seedVouchers(store, [newVoucher("WELCOME10", 3)]);
  const row = await store.get("voucher:WELCOME10");
  assert.equal(row.value.maxUses, 3);
  assert.deepEqual(row.value.redeemedBy, []);
});
