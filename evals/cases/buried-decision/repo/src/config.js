// Tunables for the account service. HISTORY_DAYS bounds how long login
// entries stay in the working set before store.purge drops them; the
// other values cover session lifetime, token size and lockout severity.

module.exports = {
  HISTORY_DAYS: 14,
  SESSION_HOURS: 24,
  TOKEN_BYTES: 32,
  MAX_FAILED_LOGINS: 5,
};
