const { HISTORY_DAYS } = require("./config");

const DAY_MS = 24 * 60 * 60 * 1000;

// One store holds accounts, sessions, login entries and lock counters.
// Login entries look like { userId, at, ip, userAgent }, with at as UTC
// epoch milliseconds.
function createStore() {
  return {
    logins: [],
    accounts: [],
    sessions: [],
    locks: new Map(),
    purge(now) {
      const cutoff = now - HISTORY_DAYS * DAY_MS;
      this.logins = this.logins.filter((e) => e.at >= cutoff);
    },
  };
}

function record(store, entry) {
  const login = {
    userId: entry.userId,
    at: entry.at,
    ip: entry.ip,
    userAgent: entry.userAgent,
  };
  store.logins.push(login);
  return login;
}

function countFor(store, userId) {
  return store.logins.filter((e) => e.userId === userId).length;
}

module.exports = { createStore, record, countFor };
