// Voucher codes are 4 to 12 uppercase letters or digits. The narrow
// format keeps codes unambiguous when they are read out over the phone,
// typed in by hand, or printed on tickets without any separators.

const CODE_RE = /^[A-Z0-9]{4,12}$/;

function isValidCode(code) {
  return typeof code === "string" && CODE_RE.test(code);
}

module.exports = { isValidCode };
