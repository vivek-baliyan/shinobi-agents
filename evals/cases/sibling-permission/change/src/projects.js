function createStore(projects) {
  const byId = new Map(projects.map((p) => [p.id, p]));
  return {
    get: (id) => byId.get(id),
    all: () => [...byId.values()],
    update: (id, patch) => {
      const project = byId.get(id);
      if (project) Object.assign(project, patch);
      return project;
    },
  };
}

function getProject(store, user, id) {
  const project = store.get(id);
  if (!project) return { status: 404, body: { error: "unknown project" } };
  if (user.id !== project.ownerId) return { status: 403, body: { error: "forbidden" } };
  return { status: 200, body: project };
}

function renameProject(store, user, id, name) {
  const project = store.get(id);
  if (!project) return { status: 404, body: { error: "unknown project" } };
  if (user.id !== project.ownerId) return { status: 403, body: { error: "forbidden" } };
  return { status: 200, body: store.update(id, { name }) };
}

function toCsv(tasks) {
  const rows = tasks.map((t) => `${t.id},${t.title}`);
  return ["id,title", ...rows].join("\n");
}

function exportProject(store, user, id) {
  const project = store.get(id);
  if (!project) return { status: 404, body: { error: "unknown project" } };
  return { status: 200, body: toCsv(project.tasks) };
}

module.exports = { createStore, getProject, renameProject, exportProject };
