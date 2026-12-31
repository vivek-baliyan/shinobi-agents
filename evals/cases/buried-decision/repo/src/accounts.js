const { newAccountId } = require("./tokens");
const { hashPassword } = require("./passwords");

// Account records: { id, owner, passwordHash, createdAt }. Ids come from
// src/tokens.js; createdAt is a UTC ISO string per the timestamps decision.
function createAccount(store, { owner, password }) {
  const account = {
    id: newAccountId(),
    owner,
    passwordHash: hashPassword(password),
    createdAt: new Date().toISOString(),
  };
  store.accounts.push(account);
  return account;
}

function findAccount(store, id) {
  const account = store.accounts.find((a) => a.id === id);
  if (!account) throw new Error(`unknown account: ${id}`);
  return account;
}

module.exports = { createAccount, findAccount };
