// Region codes recognised by pricing. Regions are lowercase two-to-four
// letter codes; absent, empty or unknown regions carry no regional price
// and callers fall back to the default price table in src/prices.js.

const REGIONS = ["eu", "us", "apac"];

function normalizeRegion(region) {
  if (region === undefined || region === null || region === "") return "";
  return String(region).trim().toLowerCase();
}

module.exports = { REGIONS, normalizeRegion };
