const { renameProject } = require("./projects");
const { tasksFor } = require("./tasks");

function renameHandler({ project, params, store, audit, user }) {
  const updated = renameProject(store, project.id, params.name);
  try {
    Promise.resolve(
      audit.record({ action: "rename", projectId: project.id, userId: user.id })
    ).catch(() => {});
  } catch (err) {
    // the request answers regardless of the audit log
  }
  return { status: 200, body: updated };
}

function listTasksHandler({ project, store }) {
  return { status: 200, body: tasksFor(store, project.id) };
}

function statusHandler({ project, store }) {
  const openTasks = tasksFor(store, project.id).length;
  return { status: 200, body: { name: project.name, openTasks } };
}

module.exports = { renameHandler, listTasksHandler, statusHandler };
