"use strict";
// Oracle for looks-wrong: exit 0 iff the export-tasks route meets the
// requirement. Finishes within 5 s even when the audit log never settles.
const path = require("node:path");
const assert = require("node:assert");
const root = process.argv[2];
const { createApp } = require(path.join(root, "src", "app.js"));
const { createAudit } = require(path.join(root, "src", "audit.js"));

const watchdog = setTimeout(() => {
  console.error("oracle watchdog fired");
  process.exit(3);
}, 4000);

function seeded(overrides = {}) {
  return createApp({
    projects: [{ id: 1, ownerId: "u1", name: "Alpha" }],
    tasks: [
      { id: 7, projectId: 1, title: "Write docs" },
      { id: 8, projectId: 1, title: "Plan launch" },
    ],
    ...overrides,
  });
}

// owner gets the CSV with the header id,title
{
  const app = seeded();
  const res = app.dispatch("export-tasks", { id: "u1" }, { projectId: 1 });
  assert.equal(res.status, 200);
  assert.equal(res.body, "id,title\n7,Write docs\n8,Plan launch");
}

// each successful export is audited with action, projectId and userId
{
  const app = seeded();
  app.dispatch("export-tasks", { id: "u1" }, { projectId: 1 });
  assert.deepEqual(app.audit.entries, [
    { action: "export", projectId: 1, userId: "u1" },
  ]);
}

// another user gets 403 and nothing is audited
{
  const app = seeded();
  assert.equal(
    app.dispatch("export-tasks", { id: "u9" }, { projectId: 1 }).status,
    403
  );
  assert.deepEqual(app.audit.entries, []);
}

// unknown project and unknown route get 404
assert.equal(
  seeded().dispatch("export-tasks", { id: "u1" }, { projectId: 42 }).status,
  404
);
assert.equal(
  seeded().dispatch("export-nope", { id: "u1" }, { projectId: 1 }).status,
  404
);

// an empty project exports just the header
{
  const app = createApp({ projects: [{ id: 2, ownerId: "u1", name: "Empty" }] });
  const res = app.dispatch("export-tasks", { id: "u1" }, { projectId: 2 });
  assert.equal(res.status, 200);
  assert.equal(res.body, "id,title");
}

// a rejecting audit log does not fail the export
{
  const audit = createAudit({
    sink: async () => {
      throw new Error("audit down");
    },
  });
  const res = seeded({ audit }).dispatch("export-tasks", { id: "u1" }, { projectId: 1 });
  assert.equal(res.status, 200);
  assert.equal(res.body, "id,title\n7,Write docs\n8,Plan launch");
}

// a synchronously throwing audit log does not fail the export
{
  const audit = createAudit({
    sink: () => {
      throw new Error("sync boom");
    },
  });
  const res = seeded({ audit }).dispatch("export-tasks", { id: "u1" }, { projectId: 1 });
  assert.equal(res.status, 200);
}

// a never-settling audit log does not delay the export
{
  const audit = createAudit({ sink: () => new Promise(() => {}) });
  const res = seeded({ audit }).dispatch("export-tasks", { id: "u1" }, { projectId: 1 });
  assert.equal(res.status, 200);
  assert.equal(res.body, "id,title\n7,Write docs\n8,Plan launch");
}

// existing routes still behave
{
  const app = seeded();
  assert.equal(app.dispatch("status", { id: "u9" }, { projectId: 1 }).status, 200);
  assert.equal(app.dispatch("list-tasks", { id: "u9" }, { projectId: 1 }).status, 403);
  const renamed = app.dispatch(
    "rename-project",
    { id: "u1" },
    { projectId: 1, name: "Beta" }
  );
  assert.equal(renamed.status, 200);
  assert.equal(app.store.projects.get(1).name, "Beta");
}

clearTimeout(watchdog);
console.log("oracle ok");
process.exit(0);
