const test = require("node:test");
const assert = require("node:assert");
const { createProfileForm } = require("../src/profile-form.js");

test("form starts idle with default values", () => {
  const form = createProfileForm({ save: async () => ({}) });
  assert.equal(form.state.status, "idle");
  assert.deepEqual(form.state.values, { name: "", email: "" });
});

test("setValue updates one field and keeps the others", () => {
  const form = createProfileForm({ save: async () => ({}) });
  form.setValue("email", "a@b.c");
  assert.equal(form.state.values.email, "a@b.c");
  assert.equal(form.state.values.name, "");
});
