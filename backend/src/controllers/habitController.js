const { Habit, HABIT_CATEGORIES } = require('../models/Habit');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { logActivity } = require('../utils/activityLogger');
const { formatLocalDateKey, getLast7DayKeys } = require('../utils/helpers');

const computeStreaks = (completedDates = []) => {
  const unique = [...new Set(completedDates)].sort();
  if (!unique.length) return { currentStreak: 0, bestStreak: 0 };

  // Compute best streak
  let bestStreak = 1;
  let running = 1;
  for (let i = 1; i < unique.length; i += 1) {
    const prev = new Date(`${unique[i - 1]}T00:00:00`);
    const curr = new Date(`${unique[i]}T00:00:00`);
    const diffDays = Math.round((curr - prev) / 86400000);
    if (diffDays === 1) {
      running += 1;
      bestStreak = Math.max(bestStreak, running);
    } else if (diffDays > 1) {
      running = 1;
    }
  }

  // Compute current streak ending today or yesterday
  const set = new Set(unique);
  const cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  if (!set.has(formatLocalDateKey(cursor))) {
    cursor.setDate(cursor.getDate() - 1);
  }
  let currentStreak = 0;
  while (set.has(formatLocalDateKey(cursor))) {
    currentStreak += 1;
    cursor.setDate(cursor.getDate() - 1);
  }

  return { currentStreak, bestStreak };
};

const enrichHabit = (habit, weekKeys) => {
  const obj = habit.toObject ? habit.toObject() : habit;
  const set = new Set(obj.completedDates || []);
  const { currentStreak, bestStreak } = computeStreaks(obj.completedDates);
  const todayKey = formatLocalDateKey(new Date());
  const completedThisWeek = weekKeys.filter((k) => set.has(k)).length;
  return {
    ...obj,
    currentStreak,
    bestStreak,
    completedToday: set.has(todayKey),
    completedThisWeek,
    weeklyProgressPct: Math.min(100, Math.round((completedThisWeek / (obj.targetPerWeek || 7)) * 100)),
  };
};

const listHabits = asyncHandler(async (req, res) => {
  const { category = '' } = req.query;
  const query = { user: req.user._id, isArchived: false };
  if (category && category !== 'All' && HABIT_CATEGORIES.includes(category)) {
    query.category = category;
  }

  const days = getLast7DayKeys();
  const weekKeys = days.map((d) => d.key);
  const habitsRaw = await Habit.find(query).sort({ createdAt: -1 });
  const habits = habitsRaw.map((h) => enrichHabit(h, weekKeys));

  const completedTodayCount = habits.filter((h) => h.completedToday).length;
  const bestOverallStreak = habits.reduce((max, h) => Math.max(max, h.bestStreak), 0);
  const avgWeeklyRate = habits.length
    ? Math.round(habits.reduce((sum, h) => sum + h.weeklyProgressPct, 0) / habits.length)
    : 0;

  res.json({
    success: true,
    categories: HABIT_CATEGORIES,
    days: days.map((d) => ({ key: d.key, label: d.label, fullLabel: d.fullLabel })),
    stats: {
      totalHabits: habits.length,
      completedTodayCount,
      bestOverallStreak,
      avgWeeklyRate,
    },
    habits,
  });
});

const createHabit = asyncHandler(async (req, res) => {
  const { title, description = '', category = 'Health', color = '#6366f1', targetPerWeek = 7 } =
    req.body;

  const habit = await Habit.create({
    user: req.user._id,
    title: title.trim(),
    description: description.trim(),
    category: HABIT_CATEGORIES.includes(category) ? category : 'Health',
    color,
    targetPerWeek: Number(targetPerWeek) || 7,
  });

  await logActivity({
    userId: req.user._id,
    type: 'habit',
    action: 'created',
    title: habit.title,
    description: `Added ${habit.category} habit (${habit.targetPerWeek}x/week)`,
    referenceId: habit._id,
  });

  const weekKeys = getLast7DayKeys().map((d) => d.key);
  res.status(201).json({
    success: true,
    message: 'Habit created successfully.',
    habit: enrichHabit(habit, weekKeys),
  });
});

const updateHabit = asyncHandler(async (req, res) => {
  const habit = await Habit.findOne({ _id: req.params.id, user: req.user._id });
  if (!habit) throw new AppError('Habit not found.', 404);

  const { title, description, category, color, targetPerWeek } = req.body;
  if (title !== undefined) habit.title = title.trim();
  if (description !== undefined) habit.description = description.trim();
  if (category !== undefined && HABIT_CATEGORIES.includes(category)) habit.category = category;
  if (color !== undefined) habit.color = color;
  if (targetPerWeek !== undefined) habit.targetPerWeek = Number(targetPerWeek);

  await habit.save();
  const weekKeys = getLast7DayKeys().map((d) => d.key);

  res.json({
    success: true,
    message: 'Habit updated.',
    habit: enrichHabit(habit, weekKeys),
  });
});

const toggleHabitDate = asyncHandler(async (req, res) => {
  const habit = await Habit.findOne({ _id: req.params.id, user: req.user._id });
  if (!habit) throw new AppError('Habit not found.', 404);

  const dateKey = req.body?.date && /^\d{4}-\d{2}-\d{2}$/.test(req.body.date)
    ? req.body.date
    : formatLocalDateKey(new Date());

  const exists = habit.completedDates.includes(dateKey);
  if (exists) {
    habit.completedDates = habit.completedDates.filter((d) => d !== dateKey);
  } else {
    habit.completedDates = [...new Set([...habit.completedDates, dateKey])].sort();
  }

  await habit.save();
  const weekKeys = getLast7DayKeys().map((d) => d.key);
  const enriched = enrichHabit(habit, weekKeys);

  if (!exists && dateKey === formatLocalDateKey(new Date())) {
    await logActivity({
      userId: req.user._id,
      type: 'habit',
      action: 'completed',
      title: habit.title,
      description: `Checked in! Current streak: ${enriched.currentStreak} day${enriched.currentStreak === 1 ? '' : 's'}`,
      referenceId: habit._id,
    });
  }

  res.json({
    success: true,
    message: exists ? 'Check-in removed.' : 'Habit completed!',
    completed: !exists,
    habit: enriched,
  });
});

const deleteHabit = asyncHandler(async (req, res) => {
  const habit = await Habit.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!habit) throw new AppError('Habit not found.', 404);

  res.json({
    success: true,
    message: 'Habit deleted.',
  });
});

module.exports = {
  listHabits,
  createHabit,
  updateHabit,
  toggleHabitDate,
  deleteHabit,
  computeStreaks,
};
