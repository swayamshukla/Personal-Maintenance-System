const { Activity, ACTIVITY_TYPES } = require('../models/Activity');
const { asyncHandler } = require('../middleware/errorHandler');
const { escapeRegex } = require('../utils/helpers');

const listActivities = asyncHandler(async (req, res) => {
  const { type = '', startDate = '', endDate = '', search = '', limit = '100' } = req.query;
  const query = { user: req.user._id };

  if (type && type !== 'all' && ACTIVITY_TYPES.includes(type)) {
    query.type = type;
  }

  if (startDate || endDate) {
    query.occurredAt = {};
    if (startDate) {
      const s = new Date(startDate);
      s.setHours(0, 0, 0, 0);
      query.occurredAt.$gte = s;
    }
    if (endDate) {
      const e = new Date(endDate);
      e.setHours(23, 59, 59, 999);
      query.occurredAt.$lte = e;
    }
  }

  if (search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [{ title: rx }, { description: rx }, { action: rx }];
  }

  const parsedLimit = Math.min(250, Math.max(1, Number(limit) || 100));

  const [activities, countsAgg] = await Promise.all([
    Activity.find(query).sort({ occurredAt: -1, createdAt: -1 }).limit(parsedLimit),
    Activity.aggregate([
      { $match: { user: req.user._id } },
      { $group: { _id: '$type', count: { $sum: 1 } } },
    ]),
  ]);

  const typeCounts = {
    document: 0,
    picture: 0,
    note: 0,
    work: 0,
    gym: 0,
    habit: 0,
    expense: 0,
    task: 0,
    problem: 0,
  };
  for (const row of countsAgg) {
    if (row._id in typeCounts) typeCounts[row._id] = row.count;
  }

  res.json({
    success: true,
    count: activities.length,
    typeCounts,
    activities,
  });
});

module.exports = { listActivities };
