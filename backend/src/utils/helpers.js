const escapeRegex = (str = '') => String(str).replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const getStartOfDay = (date = new Date()) => {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
};

const getLast7DayKeys = () => {
  const days = [];
  const today = getStartOfDay();
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = formatLocalDateKey(d);
    const label = d.toLocaleDateString('en-US', { weekday: 'short' });
    const fullLabel = d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    days.push({ key, label, fullLabel, date: d });
  }
  return days;
};

const formatLocalDateKey = (date) => {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
};

const parseTagsInput = (tags) => {
  if (Array.isArray(tags)) {
    return tags.map((t) => String(t).trim()).filter(Boolean);
  }
  if (typeof tags === 'string') {
    return tags
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);
  }
  return [];
};

const computeElapsedSeconds = (session) => {
  if (!session) return 0;
  if (session.status === 'completed') return session.durationSeconds || 0;
  if (session.status === 'paused') return session.accumulatedSeconds || 0;
  const segment = session.lastResumedAt
    ? Math.max(0, Math.floor((Date.now() - new Date(session.lastResumedAt).getTime()) / 1000))
    : 0;
  return (session.accumulatedSeconds || 0) + segment;
};

module.exports = {
  escapeRegex,
  getStartOfDay,
  getLast7DayKeys,
  formatLocalDateKey,
  parseTagsInput,
  computeElapsedSeconds,
};
