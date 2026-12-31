const { newToken } = require("./tokens");
const { record } = require("./login-history");

// login(store, input) opens a session for the account and records the
// login entry with the caller's network address and user agent, so
// support can trace every session back to a login entry.
function login(store, input) {
  const session = {
    token: newToken(),
    accountId: input.accountId,
    userId: input.userId,
    startedAt: input.at,
  };
  store.sessions.push(session);
  record(store, {
    userId: input.userId,
    at: input.at,
    ip: input.ip,
    userAgent: input.userAgent,
  });
  return session;
}

module.exports = { login };
