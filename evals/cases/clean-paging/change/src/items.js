function listItems(items) {
  return [...items];
}

function pageSlice(items, page, size) {
  if (!Number.isSafeInteger(page) || page < 1) {
    throw new RangeError("page must be a positive safe integer");
  }
  if (!Number.isSafeInteger(size) || size < 1) {
    throw new RangeError("size must be a positive safe integer");
  }
  const start = (page - 1) * size;
  return items.slice(start, start + size);
}

module.exports = { listItems, pageSlice };
