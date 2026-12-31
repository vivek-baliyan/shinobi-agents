// toCsv(rows, header) renders rows of cells under a header line.

function toCsv(rows, header) {
  return [header, ...rows.map((cells) => cells.join(","))].join("\n");
}

module.exports = { toCsv };
