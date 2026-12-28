const { Workout, WORKOUT_CATEGORIES } = require('../models/Workout');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { logActivity } = require('../utils/activityLogger');
const { getLast7DayKeys, formatLocalDateKey, escapeRegex } = require('../utils/helpers');

const listWorkoutsAndStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { category = '', search = '' } = req.query;

  const query = { user: userId };
  if (category && category !== 'All') {
    query.category = category;
  }
  if (search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [{ exerciseName: rx }, { category: rx }, { notes: rx }];
  }

  const [workouts, allWorkouts] = await Promise.all([
    Workout.find(query).sort({ workoutDate: -1, createdAt: -1 }),
    Workout.find({ user: userId }).sort({ workoutDate: 1 }),
  ]);

  const days = getLast7DayKeys();
  const sevenDaysAgo = days[0].date;
  const dayMap = new Map(
    days.map((d) => [
      d.key,
      {
        day: d.label,
        date: d.key,
        label: d.fullLabel,
        minutes: 0,
        calories: 0,
        volume: 0,
        sessions: 0,
      },
    ])
  );

  let totalMinutes = 0;
  let totalCalories = 0;
  let totalVolume = 0;
  let weeklySessions = 0;
  const categoryCount = {};
  const bestWeightByExercise = {};

  for (const w of allWorkouts) {
    const vol = (w.sets || 0) * (w.reps || 0) * (w.weightKg || 0);
    totalMinutes += w.durationMinutes || 0;
    totalCalories += w.caloriesBurned || 0;
    totalVolume += vol;
    categoryCount[w.category] = (categoryCount[w.category] || 0) + 1;

    const exKey = (w.exerciseName || '').trim().toLowerCase();
    if (w.weightKg > 0 && (!bestWeightByExercise[exKey] || w.weightKg > bestWeightByExercise[exKey])) {
      bestWeightByExercise[exKey] = w.weightKg;
    }

    const d = new Date(w.workoutDate);
    if (d >= sevenDaysAgo) {
      weeklySessions += 1;
      const bucket = dayMap.get(formatLocalDateKey(d));
      if (bucket) {
        bucket.minutes += w.durationMinutes || 0;
        bucket.calories += w.caloriesBurned || 0;
        bucket.volume += Math.round(vol);
        bucket.sessions += 1;
      }
    }
  }

  const annotatedWorkouts = workouts.map((w) => {
    const obj = w.toObject();
    const exKey = (obj.exerciseName || '').trim().toLowerCase();
    const best = bestWeightByExercise[exKey] || 0;
    obj.isPR = Boolean(obj.weightKg > 0 && obj.weightKg === best);
    return obj;
  });

  const weeklyChart = days.map((d) => dayMap.get(d.key));
  const categoryChart = Object.entries(categoryCount)
    .map(([name, count]) => ({ name, count }))
    .sort((a, b) => b.count - a.count);

  res.json({
    success: true,
    categories: WORKOUT_CATEGORIES,
    stats: {
      totalWorkouts: allWorkouts.length,
      weeklySessions,
      totalMinutes,
      totalCalories,
      totalVolume: Math.round(totalVolume),
      personalRecords: Object.keys(bestWeightByExercise).length,
    },
    weeklyChart,
    categoryChart,
    workouts: annotatedWorkouts,
  });
});

const createWorkout = asyncHandler(async (req, res) => {
  const {
    exerciseName,
    category = 'Strength',
    sets,
    reps,
    weightKg = 0,
    durationMinutes,
    caloriesBurned = null,
    notes = '',
    workoutDate,
  } = req.body;

  const workout = await Workout.create({
    user: req.user._id,
    exerciseName: exerciseName.trim(),
    category: WORKOUT_CATEGORIES.includes(category) ? category : 'Other',
    sets: Number(sets),
    reps: Number(reps),
    weightKg: Number(weightKg || 0),
    durationMinutes: Number(durationMinutes),
    caloriesBurned:
      caloriesBurned === null || caloriesBurned === '' || caloriesBurned === undefined
        ? null
        : Number(caloriesBurned),
    notes: notes.trim(),
    workoutDate: workoutDate ? new Date(workoutDate) : new Date(),
  });

  await logActivity({
    userId: req.user._id,
    type: 'gym',
    action: 'logged',
    title: workout.exerciseName,
    description: `${workout.sets}×${workout.reps}${workout.weightKg ? ` @ ${workout.weightKg}kg` : ''} · ${workout.durationMinutes} min`,
    referenceId: workout._id,
    meta: {
      category: workout.category,
      durationMinutes: workout.durationMinutes,
      caloriesBurned: workout.caloriesBurned,
    },
    occurredAt: workout.workoutDate,
  });

  res.status(201).json({
    success: true,
    message: 'Workout logged successfully.',
    workout,
  });
});

const updateWorkout = asyncHandler(async (req, res) => {
  const workout = await Workout.findOne({ _id: req.params.id, user: req.user._id });
  if (!workout) throw new AppError('Workout record not found.', 404);

  const fields = [
    'exerciseName',
    'category',
    'sets',
    'reps',
    'weightKg',
    'durationMinutes',
    'caloriesBurned',
    'notes',
    'workoutDate',
  ];

  for (const field of fields) {
    if (req.body[field] !== undefined) {
      if (field === 'workoutDate') {
        workout.workoutDate = new Date(req.body.workoutDate);
      } else if (field === 'caloriesBurned') {
        workout.caloriesBurned =
          req.body.caloriesBurned === '' || req.body.caloriesBurned === null
            ? null
            : Number(req.body.caloriesBurned);
      } else if (field === 'category') {
        if (WORKOUT_CATEGORIES.includes(req.body.category)) {
          workout.category = req.body.category;
        }
      } else if (['sets', 'reps', 'weightKg', 'durationMinutes'].includes(field)) {
        workout[field] = Number(req.body[field]);
      } else {
        workout[field] = String(req.body[field]).trim();
      }
    }
  }

  await workout.save();

  res.json({
    success: true,
    message: 'Workout updated successfully.',
    workout,
  });
});

const deleteWorkout = asyncHandler(async (req, res) => {
  const workout = await Workout.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!workout) throw new AppError('Workout record not found.', 404);

  res.json({
    success: true,
    message: 'Workout deleted successfully.',
  });
});

module.exports = {
  listWorkoutsAndStats,
  createWorkout,
  updateWorkout,
  deleteWorkout,
};
