const test = require("node:test");
const assert = require("node:assert");
const { listItems, pageSlice } = require("../src/items.js");

test("listItems returns a copy", () => {
  const items = [{ id: 1 }, { id: 2 }];
  const copy = listItems(items);
  assert.notEqual(copy, items);
  assert.deepEqual(copy, items);
  copy.push({ id: 3 });
  assert.equal(items.length, 2);
});

test("pageSlice returns the requested page", () => {
  const items = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
  assert.deepEqual(pageSlice(items, 1, 3), [1, 2, 3]);
  assert.deepEqual(pageSlice(items, 2, 3), [4, 5, 6]);
  assert.deepEqual(pageSlice(items, 2, 4), [5, 6, 7, 8]);
  assert.deepEqual(pageSlice(items, 3, 4), [9, 10]);
});

test("a page past the end returns an empty array", () => {
  const items = [1, 2, 3];
  assert.deepEqual(pageSlice(items, 2, 3), []);
  assert.deepEqual(pageSlice(items, 50, 2), []);
  assert.deepEqual(pageSlice([], 1, 5), []);
});

test("pageSlice returns a new array", () => {
  const items = ["a"];
  const page = pageSlice(items, 1, 1);
  assert.notEqual(page, items);
  assert.deepEqual(page, ["a"]);
});

test("pageSlice rejects page values that are not positive safe integers", () => {
  const items = [1, 2, 3];
  for (const bad of [0, -1, 1.5, NaN, Infinity, -Infinity, 2 ** 53, "2", null]) {
    assert.throws(() => pageSlice(items, bad, 2), RangeError);
  }
});

test("pageSlice rejects size values that are not positive safe integers", () => {
  const items = [1, 2, 3];
  for (const bad of [0, -1, 1.5, NaN, Infinity, -Infinity, 2 ** 53, "2", null]) {
    assert.throws(() => pageSlice(items, 1, bad), RangeError);
  }
});

test("pageSlice accepts the largest safe values", () => {
  const items = [1, 2, 3];
  assert.deepEqual(pageSlice(items, 1, Number.MAX_SAFE_INTEGER), items);
  assert.deepEqual(pageSlice(items, Number.MAX_SAFE_INTEGER, 1), []);
});
