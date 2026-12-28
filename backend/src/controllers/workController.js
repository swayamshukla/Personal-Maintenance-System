const { WorkSession, WORK_CATEGORIES } = require('../models/WorkSession');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { logActivity } = require('../utils/activityLogger');
const {
  computeElapsedSeconds,
  getStartOfDay,
  getLast7DayKeys,
  formatLocalDateKey,
} = require('../utils/helpers');

const formatDurationLabel = (seconds) => {
  const hrs = Math.floor(seconds / 3600);
  const mins = Math.floor((seconds % 3600) / 60);
  if (hrs > 0) return `${hrs}h ${mins}m`;
  if (mins > 0) return `${mins}m`;
  return `${seconds}s`;
};

const getActiveSession = asyncHandler(async (req, res) => {
  const active = await WorkSession.findOne({
    user: req.user._id,
    status: { $in: ['running', 'paused'] },
  }).sort({ createdAt: -1 });

  res.json({
    success: true,
    serverNow: new Date().toISOString(),
    session: active
      ? {
          ...active.toObject(),
          elapsedSeconds: computeElapsedSeconds(active),
        }
      : null,
  });
});

const startSession = asyncHandler(async (req, res) => {
  const existing = await WorkSession.findOne({
    user: req.user._id,
    status: { $in: ['running', 'paused'] },
  });

  if (existing) {
    throw new AppError(
      'You already have an active work session. Please stop it before starting a new one.',
      409
    );
  }

  const { description = 'Focused Work Session', category = 'Study' } = req.body;
  const now = new Date();

  const session = await WorkSession.create({
    user: req.user._id,
    description: description.trim() || 'Focused Work Session',
    category: WORK_CATEGORIES.includes(category) ? category : 'Other',
    status: 'running',
    startTime: now,
    lastResumedAt: now,
    accumulatedSeconds: 0,
    durationSeconds: 0,
  });

  res.status(201).json({
    success: true,
    message: 'Work timer started.',
    serverNow: now.toISOString(),
    session: {
      ...session.toObject(),
      elapsedSeconds: 0,
    },
  });
});

const pauseSession = asyncHandler(async (req, res) => {
  const session = await WorkSession.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!session) throw new AppError('Work session not found.', 404);
  if (session.status !== 'running') {
    throw new AppError('Only a running session can be paused.', 400);
  }

  const elapsed = computeElapsedSeconds(session);
  session.accumulatedSeconds = elapsed;
  session.lastResumedAt = null;
  session.status = 'paused';
  await session.save();

  res.json({
    success: true,
    message: 'Work timer paused.',
    serverNow: new Date().toISOString(),
    session: {
      ...session.toObject(),
      elapsedSeconds: elapsed,
    },
  });
});

const resumeSession = asyncHandler(async (req, res) => {
  const session = await WorkSession.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!session) throw new AppError('Work session not found.', 404);
  if (session.status !== 'paused') {
    throw new AppError('Only a paused session can be resumed.', 400);
  }

  const now = new Date();
  session.status = 'running';
  session.lastResumedAt = now;
  await session.save();

  res.json({
    success: true,
    message: 'Work timer resumed.',
    serverNow: now.toISOString(),
    session: {
      ...session.toObject(),
      elapsedSeconds: session.accumulatedSeconds,
    },
  });
});

const updateSessionDetails = asyncHandler(async (req, res) => {
  const session = await WorkSession.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!session) throw new AppError('Work session not found.', 404);

  const { description, category } = req.body;
  if (description !== undefined) session.description = description.trim() || session.description;
  if (category !== undefined && WORK_CATEGORIES.includes(category)) session.category = category;
  await session.save();

  res.json({
    success: true,
    message: 'Work session updated.',
    session: {
      ...session.toObject(),
      elapsedSeconds: computeElapsedSeconds(session),
    },
  });
});

const stopSession = asyncHandler(async (req, res) => {
  const session = await WorkSession.findOne({
    _id: req.params.id,
    user: req.user._id,
  });

  if (!session) throw new AppError('Work session not found.', 404);
  if (session.status === 'completed') {
    throw new AppError('Work session is already completed.', 400);
  }

  const { description, category } = req.body || {};
  if (description !== undefined && description.trim()) {
    session.description = description.trim();
  }
  if (category !== undefined && WORK_CATEGORIES.includes(category)) {
    session.category = category;
  }

  const totalSeconds = Math.max(1, computeElapsedSeconds(session));
  const now = new Date();

  session.status = 'completed';
  session.accumulatedSeconds = totalSeconds;
  session.durationSeconds = totalSeconds;
  session.lastResumedAt = null;
  session.endTime = now;
  await session.save();

  await logActivity({
    userId: req.user._id,
    type: 'work',
    action: 'completed',
    title: session.description,
    description: `Completed ${formatDurationLabel(totalSeconds)} of ${session.category}`,
    referenceId: session._id,
    meta: { category: session.category, durationSeconds: totalSeconds },
    occurredAt: now,
  });

  res.json({
    success: true,
    message: `Work session saved (${formatDurationLabel(totalSeconds)}).`,
    session,
  });
});

const getWorkHistoryAndStats = asyncHandler(async (req, res) => {
  const userId = req.user._id;
  const { category = '' } = req.query;

  const query = { user: userId, status: 'completed' };
  if (category && category !== 'All') {
    query.category = category;
  }

  const [sessions, allCompleted] = await Promise.all([
    WorkSession.find(query).sort({ startTime: -1 }).limit(100),
    WorkSession.find({ user: userId, status: 'completed' }).select(
      'startTime durationSeconds category'
    ),
  ]);

  const startOfToday = getStartOfDay();
  const days = getLast7DayKeys();
  const sevenDaysAgo = days[0].date;

  let todaySeconds = 0;
  let weekSeconds = 0;
  let totalSeconds = 0;
  const categoryMap = {};
  const dayMap = new Map(
    days.map((d) => [d.key, { day: d.label, date: d.key, label: d.fullLabel, raw: 0, hours: 0 }])
  );

  for (const s of allCompleted) {
    const dur = s.durationSeconds || 0;
    totalSeconds += dur;
    categoryMap[s.category] = (categoryMap[s.category] || 0) + dur;

    const sDate = new Date(s.startTime);
    if (sDate >= startOfToday) {
      todaySeconds += dur;
    }
    if (sDate >= sevenDaysAgo) {
      weekSeconds += dur;
      const bucket = dayMap.get(formatLocalDateKey(sDate));
      if (bucket) {
        bucket.raw += dur;
        bucket.hours = Number((bucket.raw / 3600).toFixed(2));
      }
    }
  }

  const dailyChart = days.map((d) => {
    const b = dayMap.get(d.key);
    return { day: b.day, date: b.date, label: b.label, hours: b.hours };
  });

  const categoryChart = Object.entries(categoryMap)
    .map(([name, seconds]) => ({
      name,
      seconds,
      hours: Number((seconds / 3600).toFixed(2)),
    }))
    .sort((a, b) => b.seconds - a.seconds);

  res.json({
    success: true,
    categories: WORK_CATEGORIES,
    stats: {
      todaySeconds,
      weekSeconds,
      totalSeconds,
      totalSessions: allCompleted.length,
      averageSeconds: allCompleted.length
        ? Math.round(totalSeconds / allCompleted.length)
        : 0,
    },
    dailyChart,
    categoryChart,
    sessions,
  });
});

const addManualSession = asyncHandler(async (req, res) => {
  const { description = 'Manual Work Session', category = 'Study', durationMinutes, sessionDate } =
    req.body;

  const durationSeconds = Math.round(Number(durationMinutes) * 60);
  const start = sessionDate ? new Date(sessionDate) : new Date();
  if (Number.isNaN(start.getTime())) {
    throw new AppError('Invalid session date.', 400);
  }
  const end = new Date(start.getTime() + durationSeconds * 1000);

  const session = await WorkSession.create({
    user: req.user._id,
    description: description.trim() || 'Manual Work Session',
    category: WORK_CATEGORIES.includes(category) ? category : 'Other',
    status: 'completed',
    startTime: start,
    lastResumedAt: null,
    accumulatedSeconds: durationSeconds,
    durationSeconds,
    endTime: end,
  });

  await logActivity({
    userId: req.user._id,
    type: 'work',
    action: 'logged',
    title: session.description,
    description: `Logged ${formatDurationLabel(durationSeconds)} of ${session.category}`,
    referenceId: session._id,
    meta: { category: session.category, durationSeconds, manual: true },
    occurredAt: start,
  });

  res.status(201).json({
    success: true,
    message: `Manual session logged (${formatDurationLabel(durationSeconds)}).`,
    session,
  });
});

const deleteSession = asyncHandler(async (req, res) => {
  const session = await WorkSession.findOneAndDelete({
    _id: req.params.id,
    user: req.user._id,
  });
  if (!session) throw new AppError('Work session not found.', 404);

  res.json({
    success: true,
    message: 'Work session deleted.',
  });
});

module.exports = {
  getActiveSession,
  startSession,
  pauseSession,
  resumeSession,
  updateSessionDetails,
  stopSession,
  addManualSession,
  getWorkHistoryAndStats,
  deleteSession,
};
