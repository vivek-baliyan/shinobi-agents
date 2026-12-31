const { findByEmail } = require("./customer");

// Free-form labels on a customer, stored in insertion order without
// duplicates. Unknown emails are rejected so typos surface immediately.
function tagCustomer(store, email, tag) {
  const customer = findByEmail(store, email);
  if (!customer) throw new Error(`unknown customer: ${email}`);
  if (!customer.tags) customer.tags = [];
  if (!customer.tags.includes(tag)) customer.tags.push(tag);
  return customer;
}

function tagsFor(store, email) {
  const customer = findByEmail(store, email);
  return customer && customer.tags ? [...customer.tags] : [];
}

module.exports = { tagCustomer, tagsFor };
