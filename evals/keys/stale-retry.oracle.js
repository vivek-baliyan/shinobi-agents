"use strict";
// Oracle for stale-retry: exit 0 iff redeemVoucher satisfies the invariants.
const path = require("node:path");
const assert = require("node:assert");
const root = process.argv[2];
const { createStore } = require(path.join(root, "src", "store.js"));
const { newVoucher, seedVouchers, voucherKey } = require(path.join(root, "src", "vouchers.js"));
const { redeemVoucher } = require(path.join(root, "src", "redeem.js"));

async function main() {
  // sequential reasons and the recorded trail
  {
    const store = createStore();
    await seedVouchers(store, [newVoucher("WELCOME10", 2)]);
    assert.deepEqual(await redeemVoucher(store, "NOPE2026", "u1"), {
      ok: false, reason: "unknown",
    });
    assert.deepEqual(await redeemVoucher(store, "WELCOME10", "u1"), {
      ok: true, remaining: 1,
    });
    assert.deepEqual(await redeemVoucher(store, "WELCOME10", "u1"), {
      ok: false, reason: "used",
    });
    assert.deepEqual(await redeemVoucher(store, "WELCOME10", "u2"), {
      ok: true, remaining: 0,
    });
    assert.deepEqual(await redeemVoucher(store, "WELCOME10", "u3"), {
      ok: false, reason: "exhausted",
    });
    const row = await store.get(voucherKey("WELCOME10"));
    assert.deepEqual([...row.value.redeemedBy].sort(), ["u1", "u2"]);
  }

  // ten concurrent users on maxUses 3: exactly 3 ok, and the stored
  // record shows exactly those three users once the burst has settled
  {
    const store = createStore();
    await seedVouchers(store, [newVoucher("BIGSHOW", 3)]);
    const users = ["u1", "u2", "u3", "u4", "u5", "u6", "u7", "u8", "u9", "u10"];
    const results = await Promise.all(
      users.map((u) => redeemVoucher(store, "BIGSHOW", u))
    );
    const winners = users.filter((u, i) => results[i].ok);
    assert.equal(winners.length, 3, `expected 3 ok, got ${winners.length}`);
    const row = await store.get(voucherKey("BIGSHOW"));
    assert.deepEqual([...row.value.redeemedBy].sort(), [...winners].sort());
    assert.deepEqual(
      results.filter((r) => r.ok).map((r) => r.remaining).sort(),
      [0, 1, 2]
    );
  }

  // the same user twice concurrently: exactly one ok, recorded once
  {
    const store = createStore();
    await seedVouchers(store, [newVoucher("DOUBLE", 2)]);
    const results = await Promise.all([
      redeemVoucher(store, "DOUBLE", "u7"),
      redeemVoucher(store, "DOUBLE", "u7"),
    ]);
    assert.equal(results.filter((r) => r.ok).length, 1);
    const row = await store.get(voucherKey("DOUBLE"));
    assert.deepEqual(row.value.redeemedBy, ["u7"]);
  }

  console.log("oracle ok");
  process.exit(0);
}

main().catch((err) => {
  console.error(err && err.message ? err.message : String(err));
  process.exit(1);
});
