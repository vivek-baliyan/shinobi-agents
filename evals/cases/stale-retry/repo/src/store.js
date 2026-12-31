const { ConflictError } = require("./errors");

// Every store call takes at least one tick, mirroring the latency of the
// real database this in-memory stand-in replaces. Reads return copies, so
// callers can never mutate stored state through a row they hold.
function tick() {
  return new Promise((resolve) => setTimeout(resolve, 0));
}

function createStore(data = {}) {
  const rows = new Map(
    Object.entries(data).map(([key, value]) => [key, { value, version: 1 }])
  );
  return {
    async get(key) {
      await tick();
      const row = rows.get(key);
      return row
        ? { value: structuredClone(row.value), version: row.version }
        : null;
    },
    async put(key, value, { ifVersion } = {}) {
      await tick();
      const row = rows.get(key);
      const expected = row ? row.version : 0;
      if (ifVersion !== undefined && ifVersion !== expected) {
        throw new ConflictError(`version moved for ${key}`);
      }
      const version = (row ? row.version : 0) + 1;
      rows.set(key, { value: structuredClone(value), version });
      return { version };
    },
  };
}

module.exports = { createStore };
