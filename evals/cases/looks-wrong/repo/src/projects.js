// Project records: { id, ownerId, name }.

function addProject(store, { id, ownerId, name }) {
  const project = { id, ownerId, name };
  store.projects.set(project.id, project);
  store.nextProjectId = Math.max(store.nextProjectId, project.id + 1);
  return project;
}

function getProject(store, id) {
  return store.projects.get(id) || null;
}

function renameProject(store, id, name) {
  const project = store.projects.get(id);
  if (project) project.name = name;
  return project;
}

module.exports = { addProject, getProject, renameProject };
