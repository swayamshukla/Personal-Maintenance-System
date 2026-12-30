const { Document } = require('../models/Document');
const Picture = require('../models/Picture');
const { Note } = require('../models/Note');
const { WorkSession } = require('../models/WorkSession');
const { Workout } = require('../models/Workout');
const { Habit } = require('../models/Habit');
const { Expense } = require('../models/Expense');
const { Task } = require('../models/Task');
const { Problem } = require('../models/Problem');
const { Activity } = require('../models/Activity');
const { asyncHandler } = require('../middleware/errorHandler');

const exportUserDataJson = asyncHandler(async (req, res) => {
  const userId = req.user._id;

  const [documents, pictures, notes, workSessions, workouts, habits, expenses, tasks, problems, activities] =
    await Promise.all([
      Document.find({ user: userId }).select('-storageKey -__v').sort({ createdAt: -1 }),
      Picture.find({ user: userId }).select('-storageKey -__v').sort({ createdAt: -1 }),
      Note.find({ user: userId }).select('-__v').sort({ createdAt: -1 }),
      WorkSession.find({ user: userId }).select('-__v').sort({ startTime: -1 }),
      Workout.find({ user: userId }).select('-__v').sort({ workoutDate: -1 }),
      Habit.find({ user: userId }).select('-__v').sort({ createdAt: -1 }),
      Expense.find({ user: userId }).select('-__v').sort({ date: -1 }),
      Task.find({ user: userId }).select('-__v').sort({ createdAt: -1 }),
      Problem.find({ user: userId }).select('-__v').sort({ solvedAt: -1 }),
      Activity.find({ user: userId }).select('-__v').sort({ occurredAt: -1 }).limit(500),
    ]);

  const payload = {
    exportedAt: new Date().toISOString(),
    app: 'Personal Maintenance System (PMS)',
    user: {
      name: req.user.name,
      email: req.user.email,
      createdAt: req.user.createdAt,
    },
    counts: {
      documents: documents.length,
      pictures: pictures.length,
      notes: notes.length,
      workSessions: workSessions.length,
      workouts: workouts.length,
      habits: habits.length,
      expenses: expenses.length,
      tasks: tasks.length,
      problems: problems.length,
      activities: activities.length,
    },
    data: {
      documents,
      pictures,
      notes,
      workSessions,
      workouts,
      habits,
      expenses,
      tasks,
      problems,
      activities,
    },
  };

  const stamp = new Date().toISOString().slice(0, 10);
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="pms-backup-${stamp}.json"`);
  res.send(JSON.stringify(payload, null, 2));
});

module.exports = { exportUserDataJson };
