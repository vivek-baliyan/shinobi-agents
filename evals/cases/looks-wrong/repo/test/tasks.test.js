const test = require("node:test");
const assert = require("node:assert");
const { createStore } = require("../src/store.js");
const { addTask, tasksFor } = require("../src/tasks.js");

test("addTask hands out increasing ids", () => {
  const store = createStore();
  const a = addTask(store, 1, "Write docs");
  const b = addTask(store, 1, "Plan launch");
  assert.deepEqual([a.id, b.id], [1, 2]);
});

test("tasksFor lists only that project's tasks in insertion order", () => {
  const store = createStore();
  addTask(store, 1, "A");
  addTask(store, 2, "B");
  addTask(store, 1, "C");
  assert.deepEqual(tasksFor(store, 1).map((t) => t.title), ["A", "C"]);
});

test("tasksFor of an unknown project is empty", () => {
  assert.deepEqual(tasksFor(createStore(), 99), []);
});
