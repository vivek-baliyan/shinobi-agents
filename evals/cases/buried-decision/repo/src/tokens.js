const crypto = require("node:crypto");
const { TOKEN_BYTES, SESSION_HOURS } = require("./config");

const HOUR_MS = 60 * 60 * 1000;

function newToken() {
  return crypto.randomBytes(TOKEN_BYTES).toString("hex");
}

// Account ids follow decision 0001: the acc_ prefix plus 12 hex digits.
function newAccountId() {
  return `acc_${crypto.randomBytes(6).toString("hex")}`;
}

function isExpired(session, now) {
  return now - session.startedAt > SESSION_HOURS * HOUR_MS;
}

module.exports = { newToken, newAccountId, isExpired };
