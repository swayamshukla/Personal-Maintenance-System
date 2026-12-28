const { Task, TASK_PRIORITIES, TASK_STATUSES, TASK_CATEGORIES } = require('../models/Task');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { logActivity } = require('../utils/activityLogger');
const { escapeRegex } = require('../utils/helpers');

const isOverdue = (task) => {
  if (!task.dueDate || task.status === 'done') return false;
  const endOfDue = new Date(task.dueDate);
  endOfDue.setHours(23, 59, 59, 999);
  return endOfDue < new Date();
};

const listTasks = asyncHandler(async (req, res) => {
  const { status = '', priority = '', category = '', search = '' } = req.query;
  const userId = req.user._id;
  const query = { user: userId };

  if (status && status !== 'all' && TASK_STATUSES.includes(status)) {
    query.status = status;
  }
  if (priority && priority !== 'all' && TASK_PRIORITIES.includes(priority)) {
    query.priority = priority;
  }
  if (category && category !== 'All' && TASK_CATEGORIES.includes(category)) {
    query.category = category;
  }
  if (search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [{ title: rx }, { description: rx }];
  }

  const [tasks, allTasks] = await Promise.all([
    Task.find(query).sort({ status: 1, dueDate: 1, createdAt: -1 }),
    Task.find({ user: userId }).select('status priority dueDate'),
  ]);

  const stats = {
    total: allTasks.length,
    todo: 0,
    inProgress: 0,
    done: 0,
    overdue: 0,
  };

  for (const t of allTasks) {
    if (t.status === 'todo') stats.todo += 1;
    else if (t.status === 'in_progress') stats.inProgress += 1;
    else if (t.status === 'done') stats.done += 1;
    if (isOverdue(t)) stats.overdue += 1;
  }

  res.json({
    success: true,
    stats,
    priorities: TASK_PRIORITIES,
    statuses: TASK_STATUSES,
    categories: TASK_CATEGORIES,
    tasks: tasks.map((t) => ({ ...t.toObject(), isOverdue: isOverdue(t) })),
  });
});

const createTask = asyncHandler(async (req, res) => {
  const {
    title,
    description = '',
    priority = 'medium',
    status = 'todo',
    category = 'Personal',
    dueDate = null,
  } = req.body;

  const task = await Task.create({
    user: req.user._id,
    title: title.trim(),
    description: description.trim(),
    priority,
    status,
    category,
    dueDate: dueDate ? new Date(dueDate) : null,
    completedAt: status === 'done' ? new Date() : null,
  });

  await logActivity({
    userId: req.user._id,
    type: 'task',
    action: 'created',
    title: task.title,
    description: `Added ${task.priority} priority task (${task.category})`,
    referenceId: task._id,
  });

  res.status(201).json({
    success: true,
    message: 'Task created.',
    task: { ...task.toObject(), isOverdue: isOverdue(task) },
  });
});

const updateTask = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) throw new AppError('Task not found.', 404);

  const prevStatus = task.status;
  const { title, description, priority, status, category, dueDate } = req.body;

  if (title !== undefined) task.title = title.trim();
  if (description !== undefined) task.description = description.trim();
  if (priority !== undefined && TASK_PRIORITIES.includes(priority)) task.priority = priority;
  if (status !== undefined && TASK_STATUSES.includes(status)) {
    task.status = status;
    task.completedAt = status === 'done' ? new Date() : null;
  }
  if (category !== undefined && TASK_CATEGORIES.includes(category)) task.category = category;
  if (dueDate !== undefined) task.dueDate = dueDate ? new Date(dueDate) : null;

  await task.save();

  if (prevStatus !== 'done' && task.status === 'done') {
    await logActivity({
      userId: req.user._id,
      type: 'task',
      action: 'completed',
      title: task.title,
      description: `Completed ${task.category} task`,
      referenceId: task._id,
    });
  }

  res.json({
    success: true,
    message: 'Task updated.',
    task: { ...task.toObject(), isOverdue: isOverdue(task) },
  });
});

const toggleTaskDone = asyncHandler(async (req, res) => {
  const task = await Task.findOne({ _id: req.params.id, user: req.user._id });
  if (!task) throw new AppError('Task not found.', 404);

  const markingDone = task.status !== 'done';
  task.status = markingDone ? 'done' : 'todo';
  task.completedAt = markingDone ? new Date() : null;
  await task.save();

  if (markingDone) {
    await logActivity({
      userId: req.user._id,
      type: 'task',
      action: 'completed',
      title: task.title,
      description: `Completed ${task.category} task`,
      referenceId: task._id,
    });
  }

  res.json({
    success: true,
    message: markingDone ? 'Task marked done!' : 'Task reopened.',
    task: { ...task.toObject(), isOverdue: isOverdue(task) },
  });
});

const deleteTask = asyncHandler(async (req, res) => {
  const task = await Task.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!task) throw new AppError('Task not found.', 404);

  res.json({
    success: true,
    message: 'Task deleted.',
  });
});

module.exports = {
  listTasks,
  createTask,
  updateTask,
  toggleTaskDone,
  deleteTask,
  isOverdue,
};
