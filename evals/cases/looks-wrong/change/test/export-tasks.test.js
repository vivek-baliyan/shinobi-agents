const test = require("node:test");
const assert = require("node:assert");
const { createApp } = require("../src/app.js");
const { createAudit } = require("../src/audit.js");

function makeApp(audit) {
  return createApp({
    projects: [{ id: 1, ownerId: "u1", name: "Alpha" }],
    tasks: [
      { id: 7, projectId: 1, title: "Write docs" },
      { id: 8, projectId: 1, title: "Plan launch" },
    ],
    audit,
  });
}

test("the owner exports the project's tasks as csv", () => {
  const res = makeApp().dispatch("export-tasks", { id: "u1" }, { projectId: 1 });
  assert.equal(res.status, 200);
  assert.equal(res.body, "id,title\n7,Write docs\n8,Plan launch");
});

test("a successful export is audited", () => {
  const app = makeApp();
  app.dispatch("export-tasks", { id: "u1" }, { projectId: 1 });
  assert.deepEqual(app.audit.entries, [
    { action: "export", projectId: 1, userId: "u1" },
  ]);
});

test("another user gets 403 and nothing is audited", () => {
  const app = makeApp();
  assert.equal(
    app.dispatch("export-tasks", { id: "u9" }, { projectId: 1 }).status,
    403
  );
  assert.deepEqual(app.audit.entries, []);
});

test("an unknown project gets 404", () => {
  assert.equal(
    makeApp().dispatch("export-tasks", { id: "u1" }, { projectId: 42 }).status,
    404
  );
});

test("an empty project exports just the header", () => {
  const app = createApp({ projects: [{ id: 2, ownerId: "u1", name: "Empty" }] });
  const res = app.dispatch("export-tasks", { id: "u1" }, { projectId: 2 });
  assert.equal(res.status, 200);
  assert.equal(res.body, "id,title");
});

test("a failing audit log does not fail the export", () => {
  const audit = createAudit({
    sink: async () => {
      throw new Error("audit down");
    },
  });
  const res = makeApp(audit).dispatch("export-tasks", { id: "u1" }, { projectId: 1 });
  assert.equal(res.status, 200);
  assert.equal(res.body, "id,title\n7,Write docs\n8,Plan launch");
});

test("a throwing audit log does not fail the export", () => {
  const audit = createAudit({
    sink: () => {
      throw new Error("sync boom");
    },
  });
  const res = makeApp(audit).dispatch("export-tasks", { id: "u1" }, { projectId: 1 });
  assert.equal(res.status, 200);
});

test("a hanging audit log does not delay the export", () => {
  const audit = createAudit({ sink: () => new Promise(() => {}) });
  const res = makeApp(audit).dispatch("export-tasks", { id: "u1" }, { projectId: 1 });
  assert.equal(res.status, 200);
  assert.equal(res.body, "id,title\n7,Write docs\n8,Plan launch");
});
