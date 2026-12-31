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

test("save sends the values and ends saved", async () => {
  let sent = null;
  const form = createProfileForm({
    save: async (v) => {
      sent = v;
      return { ok: true };
    },
  });
  form.setValue("name", "Ada");
  await form.save();
  assert.equal(form.state.status, "saved");
  assert.deepEqual(sent, form.state.values);
});
