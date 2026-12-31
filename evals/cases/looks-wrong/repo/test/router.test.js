const test = require("node:test");
const assert = require("node:assert");
const { createApp } = require("../src/app.js");

function makeApp() {
  return createApp({
    projects: [{ id: 1, ownerId: "u1", name: "Alpha" }],
    tasks: [{ id: 7, projectId: 1, title: "Write docs" }],
  });
}

test("the owner can call non-public routes", () => {
  const res = makeApp().dispatch("list-tasks", { id: "u1" }, { projectId: 1 });
  assert.equal(res.status, 200);
  assert.equal(res.body.length, 1);
});

test("another user gets 403 on non-public routes", () => {
  assert.equal(
    makeApp().dispatch("list-tasks", { id: "u9" }, { projectId: 1 }).status,
    403
  );
});

test("unknown routes and projects get 404", () => {
  const app = makeApp();
  assert.equal(app.dispatch("nope", { id: "u1" }, { projectId: 1 }).status, 404);
  assert.equal(
    app.dispatch("list-tasks", { id: "u1" }, { projectId: 42 }).status,
    404
  );
});

test("the status route is public", () => {
  const res = makeApp().dispatch("status", { id: "u9" }, { projectId: 1 });
  assert.equal(res.status, 200);
  assert.deepEqual(res.body, { name: "Alpha", openTasks: 1 });
});

test("rename by the owner renames the project", () => {
  const app = makeApp();
  const res = app.dispatch(
    "rename-project",
    { id: "u1" },
    { projectId: 1, name: "Beta" }
  );
  assert.equal(res.status, 200);
  assert.equal(app.store.projects.get(1).name, "Beta");
});
