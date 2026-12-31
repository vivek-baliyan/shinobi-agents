// The audit log. record(entry) hands the entry to the configured sink and
// returns the resulting promise; the sink decides where entries go. A
// rejected or pending record promise belongs to the caller to handle.

function createAudit({ sink } = {}) {
  const entries = [];
  return {
    entries,
    record(entry) {
      const result = sink
        ? sink(entry)
        : (entries.push({ ...entry }), Promise.resolve());
      return Promise.resolve(result);
    },
  };
}

module.exports = { createAudit };
