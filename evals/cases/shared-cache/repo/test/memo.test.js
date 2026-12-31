const test = require("node:test");
const assert = require("node:assert");
const { memo } = require("../src/memo.js");

function fakeClock() {
  let t = 1000;
  return { now: () => t, advance: (ms) => { t += ms; } };
}

test("memo returns cached results while the ttl holds", () => {
  const clock = fakeClock();
  let calls = 0;
  const f = memo((x) => { calls += 1; return x * 2; }, { ttlMs: 1000, now: clock.now });
  assert.equal(f(3), 6);
  assert.equal(f(3), 6);
  assert.equal(calls, 1);
  assert.equal(f(4), 8);
  assert.equal(calls, 2);
});

test("memo recomputes after the ttl has passed", () => {
  const clock = fakeClock();
  let calls = 0;
  const f = memo((x) => { calls += 1; return x + 1; }, { ttlMs: 100, now: clock.now });
  f(1);
  clock.advance(101);
  f(1);
  assert.equal(calls, 2);
});

test("different inputs get their own entries", () => {
  const clock = fakeClock();
  const f = memo((x) => x * 10, { ttlMs: 1000, now: clock.now });
  assert.equal(f(1), 10);
  assert.equal(f(2), 20);
  assert.equal(f(1), 10);
});
