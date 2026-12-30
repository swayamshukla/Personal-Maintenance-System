const { Document } = require('../models/Document');
const Picture = require('../models/Picture');
const { Note } = require('../models/Note');
const { Workout } = require('../models/Workout');
const { Habit } = require('../models/Habit');
const { Expense } = require('../models/Expense');
const { Task } = require('../models/Task');
const { Problem } = require('../models/Problem');
const { asyncHandler } = require('../middleware/errorHandler');
const { escapeRegex } = require('../utils/helpers');

const globalSearch = asyncHandler(async (req, res) => {
  const q = String(req.query.q || '').trim();
  if (!q) {
    return res.json({
      success: true,
      query: '',
      results: [],
    });
  }

  const rx = new RegExp(escapeRegex(q), 'i');
  const userId = req.user._id;

  const [docs, pics, notes, workouts, habits, expenses, tasks, problems] = await Promise.all([
    Document.find({ user: userId, $or: [{ title: rx }, { description: rx }, { originalName: rx }] })
      .limit(5)
      .select('title category originalName'),
    Picture.find({ user: userId, $or: [{ title: rx }, { album: rx }, { description: rx }] })
      .limit(5)
      .select('title album'),
    Note.find({ user: userId, $or: [{ title: rx }, { content: rx }, { tags: rx }] })
      .limit(5)
      .select('title category'),
    Workout.find({ user: userId, $or: [{ exerciseName: rx }, { category: rx }, { notes: rx }] })
      .limit(5)
      .select('exerciseName category sets reps weightKg'),
    Habit.find({ user: userId, $or: [{ title: rx }, { description: rx }, { category: rx }] })
      .limit(5)
      .select('title category'),
    Expense.find({ user: userId, $or: [{ title: rx }, { category: rx }, { notes: rx }] })
      .limit(5)
      .select('title type amount category'),
    Task.find({ user: userId, $or: [{ title: rx }, { description: rx }, { category: rx }] })
      .limit(5)
      .select('title priority status category'),
    Problem.find({ user: userId, $or: [{ title: rx }, { problemId: rx }, { notes: rx }, { topics: rx }] })
      .limit(5)
      .select('title platform problemId difficulty rating language'),
  ]);

  const results = [
    ...docs.map((d) => ({
      id: d._id,
      type: 'document',
      title: d.title,
      subtitle: `${d.category} · ${d.originalName}`,
      route: '/documents',
    })),
    ...pics.map((p) => ({
      id: p._id,
      type: 'picture',
      title: p.title,
      subtitle: `Album: ${p.album}`,
      route: '/pictures',
    })),
    ...notes.map((n) => ({
      id: n._id,
      type: 'note',
      title: n.title,
      subtitle: n.category,
      route: '/notes',
    })),
    ...workouts.map((w) => ({
      id: w._id,
      type: 'gym',
      title: w.exerciseName,
      subtitle: `${w.category} · ${w.sets}×${w.reps}${w.weightKg ? ` @ ${w.weightKg}kg` : ''}`,
      route: '/gym-tracker',
    })),
    ...habits.map((h) => ({
      id: h._id,
      type: 'habit',
      title: h.title,
      subtitle: `${h.category} habit`,
      route: '/habits',
    })),
    ...expenses.map((e) => ({
      id: e._id,
      type: 'expense',
      title: e.title,
      subtitle: `${e.type === 'income' ? '+' : '-'}${e.amount.toFixed(2)} · ${e.category}`,
      route: '/expenses',
    })),
    ...tasks.map((t) => ({
      id: t._id,
      type: 'task',
      title: t.title,
      subtitle: `${t.priority} priority · ${t.status.replace('_', ' ')}`,
      route: '/tasks',
    })),
    ...problems.map((p) => ({
      id: p._id,
      type: 'problem',
      title: `${p.problemId ? `${p.problemId}. ` : ''}${p.title}`,
      subtitle: `${p.platform} · ${p.language}${p.rating ? ` · ${p.rating}` : ` · ${p.difficulty}`}`,
      route: '/coding',
    })),
  ];

  res.json({
    success: true,
    query: q,
    count: results.length,
    results,
  });
});

module.exports = { globalSearch };
