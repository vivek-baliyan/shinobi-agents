const test = require("node:test");
const assert = require("node:assert");
const { createStore } = require("../src/store.js");
const { reserveSeat } = require("../src/seats.js");
const { occupancy } = require("../src/reporting.js");

test("a free seat can be reserved once", async () => {
  const store = createStore();
  const res = await reserveSeat(store, "evt-1", "s1", "u1");
  assert.deepEqual(res, { ok: true, seatId: "s1", userId: "u1" });
  assert.deepEqual(await reserveSeat(store, "evt-1", "s1", "u2"), {
    ok: false,
    reason: "taken",
  });
});

test("unknown seats and events are rejected", async () => {
  const store = createStore();
  await assert.rejects(() => reserveSeat(store, "evt-1", "s99", "u1"));
  await assert.rejects(() => reserveSeat(store, "evt-9", "s1", "u1"));
});

test("concurrent reservations for different seats both succeed", async () => {
  const store = createStore();
  const [a, b] = await Promise.all([
    reserveSeat(store, "evt-2", "s1", "u1"),
    reserveSeat(store, "evt-2", "s2", "u2"),
  ]);
  assert.deepEqual([a.ok, b.ok], [true, true]);
  assert.deepEqual(await occupancy(store, "evt-2"), {
    eventId: "evt-2",
    total: 2,
    taken: 2,
    free: 0,
  });
});
