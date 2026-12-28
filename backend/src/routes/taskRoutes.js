const express = require('express');
const { z } = require('zod');
const {
  listTasks,
  createTask,
  updateTask,
  toggleTaskDone,
  deleteTask,
} = require('../controllers/taskController');
const { protect } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { TASK_PRIORITIES, TASK_STATUSES, TASK_CATEGORIES } = require('../models/Task');

const router = express.Router();

const createSchema = z.object({
  title: z.string().trim().min(1, 'Task title is required').max(160),
  description: z.string().trim().max(1000).optional(),
  priority: z.enum(TASK_PRIORITIES).optional(),
  status: z.enum(TASK_STATUSES).optional(),
  category: z.enum(TASK_CATEGORIES).optional(),
  dueDate: z.union([z.string(), z.null()]).optional(),
});

const updateSchema = createSchema.partial();

router.use(protect);

router.get('/', listTasks);
router.post('/', validateBody(createSchema), createTask);
router.put('/:id', validateBody(updateSchema), updateTask);
router.patch('/:id/toggle', toggleTaskDone);
router.delete('/:id', deleteTask);

module.exports = router;
