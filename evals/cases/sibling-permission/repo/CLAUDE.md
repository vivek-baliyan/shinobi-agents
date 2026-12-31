# Shinobi principles: project workspace

## Repo map
- src/projects.js — createStore(projects) in-memory store; handlers getProject(store, user, id) return {status, body}.
- test/projects.test.js — tests for src/projects.js.

## Ground truth order
1. The invariants below.
2. The requirement given in the task.
3. The code and tests in this repo.

## Invariants
- Only a project's owner may read or change that project.
- Handlers return {status, body}: 404 unknown, 403 not the owner, 200 on success.

## How to verify
- npm test (runs node --test).
- The .shinobi/ folder is part of this repo. There is no live system, database or deployment: the code and tests are everything.
