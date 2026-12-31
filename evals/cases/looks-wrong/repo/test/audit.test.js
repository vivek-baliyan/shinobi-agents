const test = require("node:test");
const assert = require("node:assert");
const { createAudit } = require("../src/audit.js");

test("record stores the entry and resolves", async () => {
  const audit = createAudit();
  await audit.record({ action: "rename", projectId: 1, userId: "u1" });
  assert.deepEqual(audit.entries, [
    { action: "rename", projectId: 1, userId: "u1" },
  ]);
});

test("a rejecting sink rejects the record promise", async () => {
  const audit = createAudit({
    sink: async () => {
      throw new Error("down");
    },
  });
  await assert.rejects(() => audit.record({ action: "rename" }));
});

test("a throwing sink throws out of record", () => {
  const audit = createAudit({
    sink: () => {
      throw new Error("sync boom");
    },
  });
  assert.throws(() => audit.record({ action: "rename" }));
});
