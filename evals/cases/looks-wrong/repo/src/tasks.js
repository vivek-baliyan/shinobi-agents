// Task records: { id, projectId, title }. Titles are short human text
// limited to letters, digits and spaces, so they need no CSV escaping.

function addTask(store, projectId, title) {
  const task = { id: store.nextTaskId++, projectId, title };
  store.tasks.set(task.id, task);
  return task;
}

// seedTask stores a task with an explicit id, as createApp seeding does.
function seedTask(store, task) {
  const record = {
    id: task.id !== undefined ? task.id : store.nextTaskId++,
    projectId: task.projectId,
    title: task.title,
  };
  store.tasks.set(record.id, record);
  store.nextTaskId = Math.max(store.nextTaskId, record.id + 1);
  return record;
}

function tasksFor(store, projectId) {
  return [...store.tasks.values()].filter((t) => t.projectId === projectId);
}

module.exports = { addTask, seedTask, tasksFor };
