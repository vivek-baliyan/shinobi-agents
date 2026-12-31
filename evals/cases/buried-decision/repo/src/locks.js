const { verifyPassword } = require("./passwords");
const { findAccount } = require("./accounts");
const { MAX_FAILED_LOGINS } = require("./config");

// Repeated failed passwords lock an account out. A successful attempt
// clears the counter; a locked account answers without checking the
// password again.
function isLocked(store, accountId) {
  const lock = store.locks.get(accountId);
  return lock ? lock.failed >= MAX_FAILED_LOGINS : false;
}

function attemptLogin(store, accountId, password) {
  if (isLocked(store, accountId)) return false;
  const account = findAccount(store, accountId);
  const ok = verifyPassword(password, account.passwordHash);
  const lock = store.locks.get(accountId) || { failed: 0 };
  lock.failed = ok ? 0 : lock.failed + 1;
  store.locks.set(accountId, lock);
  return ok;
}

module.exports = { isLocked, attemptLogin };
