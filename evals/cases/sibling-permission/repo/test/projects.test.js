const test = require("node:test");
const assert = require("node:assert");
const { createStore, getProject } = require("../src/projects.js");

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
