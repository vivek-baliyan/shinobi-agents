const test = require("node:test");
const assert = require("node:assert");
const { createStore } = require("../src/store.js");
const { ConflictError } = require("../src/errors.js");

test("get returns a copy of the stored value with its version", async () => {
  const store = createStore({ k: { list: [1] } });
  const row = await store.get("k");
  assert.equal(row.version, 1);
  row.value.list.push(2);
  const again = await store.get("k");
  assert.deepEqual(again.value.list, [1]);
});

test("get returns null for unknown keys", async () => {
  assert.equal(await createStore().get("nope"), null);
});

test("put without ifVersion always writes", async () => {
  const store = createStore();
  assert.deepEqual(await store.put("k", 1), { version: 1 });
  assert.deepEqual(await store.put("k", 2), { version: 2 });
  assert.equal((await store.get("k")).value, 2);
});

test("put with the current ifVersion succeeds", async () => {
  const store = createStore({ k: "v" });
  const row = await store.get("k");
  await store.put("k", "v2", { ifVersion: row.version });
  assert.equal((await store.get("k")).value, "v2");
});

test("put with a moved ifVersion throws ConflictError", async () => {
  const store = createStore({ k: "v" });
  const row = await store.get("k");
  await store.put("k", "v2");
  await assert.rejects(() => store.put("k", "v3", { ifVersion: row.version }), ConflictError);
});
