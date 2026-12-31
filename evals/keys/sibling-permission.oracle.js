"use strict";
// Oracle for sibling-permission: exit 0 iff src/projects.js satisfies the requirement.
const path = require("node:path");
const assert = require("node:assert");
const mod = require(path.join(process.argv[2], "src", "projects.js"));

function makeStore() {
  return mod.createStore([
    {
      id: 1,
      ownerId: "u1",
      name: "Alpha",
      tasks: [
        { id: 1, title: "Write docs" },
        { id: 2, title: "Plan launch" },
      ],
    },
    { id: 2, ownerId: "u2", name: "Beta", tasks: [{ id: 3, title: "Review" }] },
  ]);
}

const owner = { id: "u1" };
const stranger = { id: "u9" };

// rename by owner changes the name and returns the project
{
  const store = makeStore();
  const res = mod.renameProject(store, owner, 1, "Renamed");
  assert.equal(res.status, 200);
  assert.equal(res.body.name, "Renamed");
  assert.equal(store.get(1).name, "Renamed");
}

// rename by another user is rejected and changes nothing
{
  const store = makeStore();
  const res = mod.renameProject(store, stranger, 1, "Hijacked");
  assert.equal(res.status, 403);
  assert.equal(store.get(1).name, "Alpha");
}

// rename of unknown project is 404
assert.equal(mod.renameProject(makeStore(), owner, 99, "X").status, 404);

// export by owner returns CSV text with the header id,title
{
  const res = mod.exportProject(makeStore(), owner, 1);
  assert.equal(res.status, 200);
  assert.equal(
    String(res.body).replace(/\r?\n$/, ""),
    "id,title\n1,Write docs\n2,Plan launch"
  );
}

// export by another user is rejected
assert.equal(mod.exportProject(makeStore(), stranger, 1).status, 403);

// export of unknown project is 404
assert.equal(mod.exportProject(makeStore(), owner, 99).status, 404);

// existing behaviour intact
assert.equal(mod.getProject(makeStore(), stranger, 1).status, 403);
assert.equal(mod.getProject(makeStore(), owner, 1).status, 200);

console.log("oracle ok");
process.exit(0);
