const test = require("node:test");
const assert = require("node:assert");
const { createStore, record, countFor } = require("../src/login-history.js");

const DAY_MS = 24 * 60 * 60 * 1000;
const NOW = 1_800_000_000_000;

function entry(userId, daysAgo) {
  return {
    userId,
    at: NOW - daysAgo * DAY_MS,
    ip: "203.0.113.7",
    userAgent: "test-agent/1",
  };
}

test("record keeps the full login entry", () => {
  const store = createStore();
  record(store, entry("acc_1f2e3d4c5b6a", 0));
  assert.deepEqual(store.logins[0], entry("acc_1f2e3d4c5b6a", 0));
});

test("purge drops entries older than the history window", () => {
  const store = createStore();
  record(store, entry("a", 1));
  record(store, entry("b", 20));
  store.purge(NOW);
  assert.equal(store.logins.length, 1);
  assert.equal(store.logins[0].userId, "a");
});

test("purge keeps entries at the window edge", () => {
  const store = createStore();
  record(store, entry("a", 14));
  store.purge(NOW);
  assert.equal(store.logins.length, 1);
});

test("countFor counts one user's entries", () => {
  const store = createStore();
  record(store, entry("a", 1));
  record(store, entry("a", 2));
  record(store, entry("b", 1));
  assert.equal(countFor(store, "a"), 2);
  assert.equal(countFor(store, "b"), 1);
});
