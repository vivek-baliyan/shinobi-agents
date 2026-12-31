// Country segments for the CRM dashboard. Countries are compared
// case-insensitively; counts are keyed by the stored spelling.

function customersIn(store, country) {
  const wanted = String(country).trim().toLowerCase();
  return store.customers.filter((c) => c.country.toLowerCase() === wanted);
}

function countByCountry(store) {
  const counts = {};
  for (const customer of store.customers) {
    counts[customer.country] = (counts[customer.country] || 0) + 1;
  }
  return counts;
}

module.exports = { customersIn, countByCountry };
