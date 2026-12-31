// Error types shared by the store and its callers. ConflictError means
// the stored version did not match the one the caller passed.

class ConflictError extends Error {
  constructor(message) {
    super(message);
    this.name = "ConflictError";
  }
}

module.exports = { ConflictError };
