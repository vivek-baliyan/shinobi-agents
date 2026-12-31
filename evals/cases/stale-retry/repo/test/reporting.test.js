const test = require("node:test");
const assert = require("node:assert");
const { createStore } = require("../src/store.js");
const { reserveSeat } = require("../src/seats.js");
const { occupancy } = require("../src/reporting.js");

test("untouched events report as fully free", async () => {
  assert.deepEqual(await occupancy(createStore(), "evt-1"), {
    eventId: "evt-1",
    total: 4,
    taken: 0,
    free: 4,
  });
});

test("occupancy tracks reservations", async () => {
  const store = createStore();
  await reserveSeat(store, "evt-1", "s1", "u1");
  await reserveSeat(store, "evt-1", "s3", "u2");
  assert.deepEqual(await occupancy(store, "evt-1"), {
    eventId: "evt-1",
    total: 4,
    taken: 2,
    free: 2,
  });
});
