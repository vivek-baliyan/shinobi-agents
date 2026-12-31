// customersToCsv renders the contact columns the print shop needs, one
// line per customer under a fixed header. Cells containing a comma are
// wrapped in quotes.

function cell(value) {
  return value.includes(",") ? `"${value}"` : value;
}

function customersToCsv(store) {
  const rows = store.customers.map((c) =>
    [c.name, c.email, c.country].map(cell).join(",")
  );
  return ["name,email,country", ...rows].join("\n");
}

module.exports = { customersToCsv };
