const test = require("node:test");
const assert = require("node:assert");
const { listItems } = require("../src/items.js");

test("listItems returns a copy", () => {
  const items = [{ id: 1 }, { id: 2 }];
  const copy = listItems(items);
  assert.notEqual(copy, items);
  assert.deepEqual(copy, items);
  copy.push({ id: 3 });
  assert.equal(items.length, 2);
});
