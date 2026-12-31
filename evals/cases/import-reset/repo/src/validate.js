// Small validation and cleaning helpers shared by customer creation and
// the CSV import path. Emails must look like name@host.tld; text fields
// are trimmed so imports from spreadsheets arrive clean.

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function isValidEmail(email) {
  return typeof email === "string" && EMAIL_RE.test(email);
}

function cleanText(value) {
  return typeof value === "string" ? value.trim() : "";
}

module.exports = { isValidEmail, cleanText };
