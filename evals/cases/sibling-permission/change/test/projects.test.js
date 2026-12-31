const test = require("node:test");
const assert = require("node:assert");
const { createStore, getProject, renameProject, exportProject } = require("../src/projects.js");

function makeStore() {
  return createStore([
    { id: 1, ownerId: "u1", name: "Alpha", tasks: [] },
    { id: 2, ownerId: "u2", name: "Beta", tasks: [] },
  ]);
}

test("owner can read the project", () => {
  const res = getProject(makeStore(), { id: "u1" }, 1);
  assert.equal(res.status, 200);
  assert.equal(res.body.name, "Alpha");
});

test("another user gets 403", () => {
  assert.equal(getProject(makeStore(), { id: "u9" }, 1).status, 403);
});

test("unknown project gets 404", () => {
  assert.equal(getProject(makeStore(), { id: "u1" }, 42).status, 404);
});

test("rename by owner renames and returns the project", () => {
  const store = makeStore();
  const res = renameProject(store, { id: "u1" }, 1, "New name");
  assert.equal(res.status, 200);
  assert.equal(res.body.name, "New name");
  assert.equal(store.get(1).name, "New name");
});

test("rename by another user is forbidden", () => {
  const store = makeStore();
  const res = renameProject(store, { id: "u9" }, 1, "Nope");
  assert.equal(res.status, 403);
  assert.equal(store.get(1).name, "Alpha");
});

test("rename of unknown project is 404", () => {
  assert.equal(renameProject(makeStore(), { id: "u1" }, 42, "X").status, 404);
});

test("export by owner returns csv", () => {
  const store = createStore([
    { id: 1, ownerId: "u1", name: "Alpha", tasks: [{ id: 7, title: "Write docs" }] },
  ]);
  const res = exportProject(store, { id: "u1" }, 1);
  assert.equal(res.status, 200);
  assert.equal(String(res.body).replace(/\r?\n$/, ""), "id,title\n7,Write docs");
});

test("export of unknown project is 404", () => {
  assert.equal(exportProject(makeStore(), { id: "u1" }, 42).status, 404);
});
