const { Document } = require('../models/Document');
const Picture = require('../models/Picture');
const { Note } = require('../models/Note');
const { WorkSession } = require('../models/WorkSession');
const { Workout } = require('../models/Workout');
const { Activity } = require('../models/Activity');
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
  ]);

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
    },
    weeklyChart,
    workByCategory,
    recentActivities,
  });
});

module.exports = { getDashboardSummary };
