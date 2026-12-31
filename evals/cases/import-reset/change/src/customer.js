const { isValidEmail } = require("./validate");

// Every customer carries all of the DEFAULTS fields; createCustomer fills
// whatever the caller left out. Customers live in one array on the store,
// keyed by their (unique) email address.

const DEFAULTS = {
  name: "",
  email: "",
  country: "",
  notes: "",
  marketingOptOut: false,
};

function createStore() {
  return { customers: [] };
}

function findByEmail(store, email) {
  const wanted = String(email).trim().toLowerCase();
  return (
    store.customers.find((c) => c.email.toLowerCase() === wanted) || null
  );
}

function createCustomer(store, data) {
  const customer = { ...DEFAULTS, ...data };
  if (!isValidEmail(customer.email)) {
    throw new Error(`invalid email: ${customer.email}`);
  }
  if (findByEmail(store, customer.email)) {
    throw new Error(`duplicate customer: ${customer.email}`);
  }
  store.customers.push(customer);
  return customer;
}

module.exports = { DEFAULTS, createStore, findByEmail, createCustomer };
