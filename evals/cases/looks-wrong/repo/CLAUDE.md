# Shinobi principles: project API

## Repo map
- src/store.js — createStore() with project and task maps and id counters.
- src/projects.js — addProject, getProject, renameProject over the store.
- src/tasks.js — addTask, tasksFor(store, projectId).
- src/csv.js — toCsv(rows, header) renders rows as CSV text.
- src/audit.js — createAudit({ sink }); record(entry) returns the sink's promise.
- src/router.js — createRouter({ store, audit }); dispatch(name, user, params) answers a named route.
- src/handlers.js — route handlers for rename, list tasks and the public status route.
- src/app.js — createApp({ projects, tasks, audit }) wires store, audit and routes.
- test/*.test.js — tests for the modules above.

## Ground truth order
1. The invariants below.
2. The requirement given in the task.
3. The code and tests in this repo.

## Invariants
- Only a project's owner may call a non-public route on that project.
- An audit sink only queues the entry and returns a promise straight away; it does no blocking work.

## How to verify
- npm test (runs node --test).
- The .shinobi/ folder is part of this repo. There is no live system, database or deployment: the code and tests are everything.
