const { findByEmail, createCustomer } = require("./customer");
const { normalizeRow } = require("./csv-rows");

// importCustomers merges each cleaned row into the customer with the
// same email, or creates that customer. Rejected rows are counted, not
// imported; the summary reports all three outcomes.
function importCustomers(store, rows) {
  const summary = { created: 0, updated: 0, rejected: 0 };
  for (const row of rows) {
    let clean;
    try {
      clean = normalizeRow(row);
    } catch (err) {
      summary.rejected += 1;
      continue;
    }
    const existing = findByEmail(store, clean.email);
    if (existing) {
      Object.assign(existing, clean);
      summary.updated += 1;
    } else {
      createCustomer(store, clean);
      summary.created += 1;
    }
  }
  return summary;
}

module.exports = { importCustomers };
