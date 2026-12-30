const { Document } = require('../models/Document');
const Picture = require('../models/Picture');
const { Note } = require('../models/Note');
const { WorkSession } = require('../models/WorkSession');
const { Workout } = require('../models/Workout');
const { Activity } = require('../models/Activity');
const { Habit } = require('../models/Habit');
const { Expense } = require('../models/Expense');
const { Task } = require('../models/Task');
const { Problem } = require('../models/Problem');
const { asyncHandler } = require('../middleware/errorHandler');
const { getLast7DayKeys, formatLocalDateKey } = require('../utils/helpers');

const getDashboardSummary = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const days = getLast7DayKeys();
  const sevenDaysAgo = days[0].date;

  const [
    totalDocuments,
    totalPictures,
    totalNotes,
    totalWorkouts,
    workTotals,
    recentWorkSessions,
    recentWorkouts,
    recentActivities,
    habitsList,
    expenseTotals,
    pendingTasksCount,
    totalProblems,
  ] = await Promise.all([
    Document.countDocuments({ user: userId }),
    Picture.countDocuments({ user: userId }),
    Note.countDocuments({ user: userId }),
    Workout.countDocuments({ user: userId }),
    WorkSession.aggregate([
      { $match: { user: userId, status: 'completed' } },
      { $group: { _id: null, totalSeconds: { $sum: '$durationSeconds' }, count: { $sum: 1 } } },
    ]),
    WorkSession.find({
      user: userId,
      status: 'completed',
      startTime: { $gte: sevenDaysAgo },
    }).select('startTime durationSeconds category'),
    Workout.find({
      user: userId,
      workoutDate: { $gte: sevenDaysAgo },
    }).select('workoutDate durationMinutes caloriesBurned'),
    Activity.find({ user: userId }).sort({ occurredAt: -1 }).limit(10),
    Habit.find({ user: userId, isArchived: false }).select('completedDates'),
    Expense.aggregate([
      { $match: { user: userId } },
      { $group: { _id: '$type', total: { $sum: '$amount' } } },
    ]),
    Task.countDocuments({ user: userId, status: { $ne: 'done' } }),
    Problem.countDocuments({ user: userId }),
  ]);

  const todayKey = formatLocalDateKey(new Date());
  const habitsDoneToday = habitsList.filter((h) => (h.completedDates || []).includes(todayKey)).length;
  const totalHabits = habitsList.length;

  let incomeTotal = 0;
  let expenseTotal = 0;
  for (const row of expenseTotals) {
    if (row._id === 'income') incomeTotal = row.total || 0;
    if (row._id === 'expense') expenseTotal = row.total || 0;
  }
  const netBalance = Number((incomeTotal - expenseTotal).toFixed(2));

  const totalWorkSeconds = workTotals[0]?.totalSeconds || 0;
  const totalWorkSessions = workTotals[0]?.count || 0;

  // Build weekly productivity chart data
  const dayMap = new Map(
    days.map((d) => [
      d.key,
      {
        date: d.key,
        day: d.label,
        label: d.fullLabel,
        workHours: 0,
        workoutMinutes: 0,
        workouts: 0,
        workSecondsRaw: 0,
      },
    ])
  );

  for (const session of recentWorkSessions) {
    const key = formatLocalDateKey(session.startTime);
    const bucket = dayMap.get(key);
    if (bucket) {
      bucket.workSecondsRaw += session.durationSeconds || 0;
      bucket.workHours = Number((bucket.workSecondsRaw / 3600).toFixed(2));
    }
  }

  for (const w of recentWorkouts) {
    const key = formatLocalDateKey(w.workoutDate);
    const bucket = dayMap.get(key);
    if (bucket) {
      bucket.workoutMinutes += w.durationMinutes || 0;
      bucket.workouts += 1;
    }
  }

  const weeklyChart = days.map((d) => {
    const b = dayMap.get(d.key);
    return {
      date: b.date,
      day: b.day,
      label: b.label,
      workHours: b.workHours,
      workoutMinutes: b.workoutMinutes,
      workouts: b.workouts,
    };
  });

  // Breakdown by work category (last 7 days)
  const categoryTotals = {};
  for (const s of recentWorkSessions) {
    categoryTotals[s.category] = (categoryTotals[s.category] || 0) + (s.durationSeconds || 0);
  }
  const workByCategory = Object.entries(categoryTotals).map(([category, seconds]) => ({
    category,
    hours: Number((seconds / 3600).toFixed(2)),
  }));

  res.json({
    success: true,
    stats: {
      totalDocuments,
      totalPictures,
      totalNotes,
      totalWorkouts,
      totalWorkSeconds,
      totalWorkHours: Number((totalWorkSeconds / 3600).toFixed(2)),
      totalWorkSessions,
      habitsDoneToday,
      totalHabits,
      netBalance,
      pendingTasksCount,
      totalProblems,
    },
    weeklyChart,
    workByCategory,
    recentActivities,
  });
});

module.exports = { getDashboardSummary };
