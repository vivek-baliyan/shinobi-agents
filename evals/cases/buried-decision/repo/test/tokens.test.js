const test = require("node:test");
const assert = require("node:assert");
const { newToken, newAccountId, isExpired } = require("../src/tokens.js");

test("tokens and account ids are unique", () => {
  assert.notEqual(newToken(), newToken());
  assert.notEqual(newAccountId(), newAccountId());
});

test("account ids match the agreed format", () => {
  assert.match(newAccountId(), /^acc_[0-9a-f]{12}$/);
});

test("isExpired uses the configured session window", () => {
  const startedAt = 1_800_000_000_000;
  const HOUR_MS = 60 * 60 * 1000;
  assert.equal(isExpired({ startedAt }, startedAt + 1000), false);
  assert.equal(isExpired({ startedAt }, startedAt + 25 * HOUR_MS), true);
});
