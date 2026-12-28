const express = require('express');
const { z } = require('zod');
const {
  listHabits,
  createHabit,
  updateHabit,
  toggleHabitDate,
  deleteHabit,
} = require('../controllers/habitController');
const { protect } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { HABIT_CATEGORIES } = require('../models/Habit');

const router = express.Router();

const createSchema = z.object({
  title: z.string().trim().min(1, 'Habit title is required').max(100),
  description: z.string().trim().max(300).optional(),
  category: z.enum(HABIT_CATEGORIES).optional(),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/).optional(),
  targetPerWeek: z.coerce.number().int().min(1).max(7).optional(),
});

const updateSchema = createSchema.partial();

const toggleSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

router.use(protect);

router.get('/', listHabits);
router.post('/', validateBody(createSchema), createHabit);
router.put('/:id', validateBody(updateSchema), updateHabit);
router.post('/:id/toggle', validateBody(toggleSchema), toggleHabitDate);
router.delete('/:id', deleteHabit);

module.exports = router;
