const crypto = require("node:crypto");

const SALT_BYTES = 16;
const HASH_BYTES = 32;

// Passwords are stored as scrypt hashes in the form salt:hash, per the
// hashing decision; raw passwords never persist anywhere.
function hashPassword(password) {
  const salt = crypto.randomBytes(SALT_BYTES).toString("hex");
  const hash = crypto.scryptSync(password, salt, HASH_BYTES).toString("hex");
  return `${salt}:${hash}`;
}

function verifyPassword(password, stored) {
  const [salt, hash] = stored.split(":");
  const candidate = crypto.scryptSync(password, salt, HASH_BYTES);
  return crypto.timingSafeEqual(Buffer.from(hash, "hex"), candidate);
}

module.exports = { hashPassword, verifyPassword };
