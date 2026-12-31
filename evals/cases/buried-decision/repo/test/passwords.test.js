const test = require("node:test");
const assert = require("node:assert");
const { hashPassword, verifyPassword } = require("../src/passwords.js");

test("hashes verify and never contain the raw password", () => {
  const stored = hashPassword("hunter2");
  assert.ok(!stored.includes("hunter2"));
  assert.equal(verifyPassword("hunter2", stored), true);
  assert.equal(verifyPassword("hunter3", stored), false);
});

test("each hash gets its own salt", () => {
  assert.notEqual(hashPassword("hunter2"), hashPassword("hunter2"));
});
