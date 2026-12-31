// Named routes over one store. Every handler answers { status, body }.
function createRouter({ store, audit }) {
  const routes = new Map();
  return {
    route(name, handler, { public: isPublic = false } = {}) {
      routes.set(name, { handler, public: isPublic });
    },
    dispatch(name, user, params = {}) {
      const route = routes.get(name);
      if (!route) return { status: 404, body: { error: "unknown route" } };
      const project = store.projects.get(params.projectId);
      if (!project) return { status: 404, body: { error: "unknown project" } };
      if (!route.public && user.id !== project.ownerId) {
        return { status: 403, body: { error: "forbidden" } };
      }
      return route.handler({ project, params, store, audit, user });
    },
  };
}

module.exports = { createRouter };
