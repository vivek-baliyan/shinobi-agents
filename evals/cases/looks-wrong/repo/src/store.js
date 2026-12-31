// The in-memory data store. Projects and tasks live in Maps keyed by
// integer id; the counters hand out the next id for each collection.

function createStore() {
  return {
    projects: new Map(),
    tasks: new Map(),
    nextProjectId: 1,
    nextTaskId: 1,
  };
}

module.exports = { createStore };
