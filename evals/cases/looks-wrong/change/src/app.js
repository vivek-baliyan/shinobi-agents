const { createRouter } = require("./router");
const { createAudit } = require("./audit");
const { createStore } = require("./store");
const { addProject } = require("./projects");
const { seedTask } = require("./tasks");
const handlers = require("./handlers");

// createApp wires the store, the audit log and every route. Preloaded
// projects and tasks are plain records; ids are taken as given.
function createApp({ projects = [], tasks = [], audit = createAudit() } = {}) {
  const store = createStore();
  for (const project of projects) addProject(store, project);
  for (const task of tasks) seedTask(store, task);
  const router = createRouter({ store, audit });
  router.route("rename-project", handlers.renameHandler);
  router.route("list-tasks", handlers.listTasksHandler);
  router.route("status", handlers.statusHandler, { public: true });
  router.route("export-tasks", handlers.exportTasksHandler);
  return { store, audit, dispatch: router.dispatch };
}

module.exports = { createApp };
