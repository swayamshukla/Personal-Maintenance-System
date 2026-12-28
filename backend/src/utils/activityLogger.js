const { Activity } = require('../models/Activity');

const logActivity = async ({
  userId,
  type,
  action,
  title,
  description = '',
  referenceId = null,
  meta = {},
  occurredAt = new Date(),
}) => {
  try {
    await Activity.create({
      user: userId,
      type,
      action,
      title: String(title).slice(0, 200),
      description: String(description || '').slice(0, 500),
      referenceId,
      meta,
      occurredAt,
    });
  } catch (err) {
    console.warn('Activity log failed:', err.message);
  }
};

module.exports = { logActivity };
