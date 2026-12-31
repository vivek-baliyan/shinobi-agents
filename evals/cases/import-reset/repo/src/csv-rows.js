const { DEFAULTS } = require("./customer");
const { isValidEmail, cleanText } = require("./validate");

// The columns an import row must carry. Spreadsheets that miss one of
// these are rejected rather than imported with empty fields.
const IMPORT_FIELDS = ["name", "email", "country", "notes"];

// normalizeRow(row) cleans one imported row and returns the customer
// fields it describes. Missing columns and malformed emails are rejected.
function normalizeRow(row) {
  for (const field of IMPORT_FIELDS) {
    if (row[field] === undefined || row[field] === null) {
      throw new Error(`row is missing ${field}`);
    }
  }
  if (!isValidEmail(row.email)) {
    throw new Error(`invalid email: ${row.email}`);
  }
  const cleaned = {};
  for (const field of IMPORT_FIELDS) cleaned[field] = cleanText(row[field]);
  return { ...DEFAULTS, ...cleaned };
}

module.exports = { IMPORT_FIELDS, normalizeRow };
