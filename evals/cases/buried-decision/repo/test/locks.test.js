const test = require("node:test");
const assert = require("node:assert");
const { createStore } = require("../src/login-history.js");
const { createAccount } = require("../src/accounts.js");
const { isLocked, attemptLogin } = require("../src/locks.js");

function seed() {
  const store = createStore();
  const account = createAccount(store, { owner: "ada", password: "hunter2" });
  return { store, account };
}

test("correct passwords verify and wrong ones count as failures", () => {
  const { store, account } = seed();
  assert.equal(attemptLogin(store, account.id, "hunter2"), true);
  assert.equal(attemptLogin(store, account.id, "wrong"), false);
  assert.equal(isLocked(store, account.id), false);
});

test("repeated failures lock the account out", () => {
  const { store, account } = seed();
  for (let i = 0; i < 5; i++) attemptLogin(store, account.id, "wrong");
  assert.equal(isLocked(store, account.id), true);
  assert.equal(attemptLogin(store, account.id, "hunter2"), false);
});

test("a success resets the failure counter", () => {
  const { store, account } = seed();
  attemptLogin(store, account.id, "wrong");
  attemptLogin(store, account.id, "hunter2");
  assert.equal(isLocked(store, account.id), false);
});
