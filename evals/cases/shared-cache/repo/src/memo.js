// memo(fn, opts) wraps fn in a result cache with a time-to-live. Results
// are kept in a Map so repeated calls with the same inputs skip the work;
// once the ttl has passed the next call recomputes and refreshes the entry.
// `now` is injectable so callers (and tests) can drive the clock.

function memo(fn, { ttlMs = 30000, now = Date.now } = {}) {
  const cache = new Map();
  return (...args) => {
    const key = String(args[0]);
    const hit = cache.get(key);
    if (hit && now() - hit.at < ttlMs) return hit.value;
    const value = fn(...args);
    cache.set(key, { at: now(), value });
    return value;
  };
}

module.exports = { memo };
