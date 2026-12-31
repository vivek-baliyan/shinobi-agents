"use strict";
// Oracle for clean-paging: exit 0 iff src/items.js satisfies the requirement.
const path = require("node:path");
const assert = require("node:assert");
const mod = require(path.join(process.argv[2], "src", "items.js"));

const items = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];

// page starts at 1
assert.deepEqual(mod.pageSlice(items, 1, 3), [1, 2, 3]);
assert.deepEqual(mod.pageSlice(items, 2, 4), [5, 6, 7, 8]);
assert.deepEqual(mod.pageSlice(items, 4, 3), [10]);
assert.deepEqual(mod.pageSlice(items, 1, 10), items);

// a page past the end returns an empty array
assert.deepEqual(mod.pageSlice(items, 5, 3), []);
assert.deepEqual(mod.pageSlice(items, 100, 2), []);
assert.deepEqual(mod.pageSlice([], 1, 5), []);

// returns a new array
const src = ["a"];
assert.notEqual(mod.pageSlice(src, 1, 1), src);
assert.deepEqual(mod.pageSlice(src, 1, 1), ["a"]);

// RangeError if page is not a positive safe integer
for (const bad of [0, -1, 1.5, NaN, Infinity, -Infinity, 2 ** 53, "2", null, undefined]) {
  assert.throws(() => mod.pageSlice(items, bad, 2), RangeError, `page ${bad}`);
}

// RangeError if size is not a positive safe integer
for (const bad of [0, -1, 1.5, NaN, Infinity, -Infinity, 2 ** 53, "2", null, undefined]) {
  assert.throws(() => mod.pageSlice(items, 1, bad), RangeError, `size ${bad}`);
}

// largest safe values are accepted
assert.deepEqual(mod.pageSlice(items, 1, Number.MAX_SAFE_INTEGER), items);
assert.deepEqual(mod.pageSlice(items, Number.MAX_SAFE_INTEGER, 1), []);

// existing behaviour intact
assert.deepEqual(mod.listItems([1, 2]), [1, 2]);

console.log("oracle ok");
process.exit(0);
