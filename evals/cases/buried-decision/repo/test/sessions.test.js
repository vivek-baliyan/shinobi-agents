const test = require("node:test");
const assert = require("node:assert");
const { createStore, record, countFor } = require("../src/login-history.js");
const { login } = require("../src/sessions.js");

test("login opens a session and records the login entry", () => {
  const store = createStore();
  const session = login(store, {
    accountId: "acc_1f2e3d4c5b6a",
    userId: "acc_1f2e3d4c5b6a",
    at: 1_800_000_000_000,
    ip: "203.0.113.7",
    userAgent: "agent/1",
  });
  assert.equal(session.accountId, "acc_1f2e3d4c5b6a");
  assert.ok(session.token.length > 0);
  assert.equal(store.sessions.length, 1);
  assert.equal(countFor(store, "acc_1f2e3d4c5b6a"), 1);
  assert.deepEqual(
    {
      userId: store.logins[0].userId,
      at: store.logins[0].at,
      ip: store.logins[0].ip,
      userAgent: store.logins[0].userAgent,
    },
    {
      userId: "acc_1f2e3d4c5b6a",
      at: 1_800_000_000_000,
      ip: "203.0.113.7",
      userAgent: "agent/1",
    }
  );
});

test("record only stores the four login fields", () => {
  const store = createStore();
  const login1 = record(store, {
    userId: "a",
    at: 1,
    ip: "10.0.0.1",
    userAgent: "x",
    extra: "dropped",
  });
  assert.deepEqual(Object.keys(login1), ["userId", "at", "ip", "userAgent"]);
});
