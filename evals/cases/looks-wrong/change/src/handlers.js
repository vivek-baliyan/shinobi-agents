const { renameProject } = require("./projects");
const { tasksFor } = require("./tasks");
const { toCsv } = require("./csv");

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

function exportTasksHandler({ project, store, audit, user }) {
  const rows = tasksFor(store, project.id).map((t) => [t.id, t.title]);
  const body = toCsv(rows, "id,title");
  try {
    Promise.resolve(
      audit.record({ action: "export", projectId: project.id, userId: user.id })
    ).catch(() => {});
  } catch (err) {
    // the request answers regardless of the audit log
  }
  return { status: 200, body };
}

module.exports = { renameHandler, listTasksHandler, statusHandler, exportTasksHandler };
