const test = require("node:test");
const assert = require("node:assert");
const { normalizeRow } = require("../src/csv-rows.js");

const ROW = { name: " Ada ", email: "ada@example.com", country: " de ", notes: " vip " };

test("normalizeRow trims every field", () => {
  const row = normalizeRow(ROW);
  assert.equal(row.name, "Ada");
  assert.equal(row.email, "ada@example.com");
  assert.equal(row.country, "de");
  assert.equal(row.notes, "vip");
});

test("rows missing a column are rejected", () => {
  const bad = { ...ROW };
  delete bad.country;
  assert.throws(() => normalizeRow(bad));
});

test("rows with malformed emails are rejected", () => {
  assert.throws(() => normalizeRow({ ...ROW, email: "nope" }));
});
