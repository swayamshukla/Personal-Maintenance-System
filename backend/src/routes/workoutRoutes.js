const express = require('express');
const { z } = require('zod');
const {
  listWorkoutsAndStats,
  createWorkout,
  updateWorkout,
  deleteWorkout,
} = require('../controllers/workoutController');
const { protect } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { WORKOUT_CATEGORIES } = require('../models/Workout');

const router = express.Router();

const workoutSchema = z.object({
  exerciseName: z.string().trim().min(1, 'Exercise name is required').max(120),
  category: z.enum(WORKOUT_CATEGORIES).optional(),
  sets: z.coerce.number().int().min(1).max(100),
  reps: z.coerce.number().int().min(1).max(1000),
  weightKg: z.coerce.number().min(0).max(1000).optional(),
  durationMinutes: z.coerce.number().min(1).max(600),
  caloriesBurned: z.union([z.coerce.number().min(0).max(10000), z.literal(''), z.null()]).optional(),
  notes: z.string().trim().max(500).optional(),
  workoutDate: z.string().optional(),
});

const updateWorkoutSchema = workoutSchema.partial();

router.use(protect);

router.get('/', listWorkoutsAndStats);
router.post('/', validateBody(workoutSchema), createWorkout);
router.put('/:id', validateBody(updateWorkoutSchema), updateWorkout);
router.delete('/:id', deleteWorkout);

module.exports = router;
