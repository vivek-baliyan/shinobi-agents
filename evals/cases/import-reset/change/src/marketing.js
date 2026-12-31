const { findByEmail } = require("./customer");

function setMarketingOptOut(store, email, value) {
  const customer = findByEmail(store, email);
  if (!customer) throw new Error(`unknown customer: ${email}`);
  customer.marketingOptOut = value === true;
  return customer;
}

function marketingRecipients(store) {
  return store.customers
    .filter((c) => c.marketingOptOut !== true)
    .map((c) => c.email)
    .sort();
}

module.exports = { setMarketingOptOut, marketingRecipients };
