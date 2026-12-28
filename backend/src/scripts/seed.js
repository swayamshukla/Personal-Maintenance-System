const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const { Note } = require('../models/Note');
const { WorkSession } = require('../models/WorkSession');
const { Workout } = require('../models/Workout');
const { Activity } = require('../models/Activity');

const DEMO_EMAIL = 'demo@pms.local';
const DEMO_PASSWORD = 'Password123!';

const daysAgo = (n, hour = 10) => {
  const d = new Date();
  d.setDate(d.getDate() - n);
  d.setHours(hour, 0, 0, 0);
  return d;
};

async function seed() {
  await connectDB();

  let user = await User.findOne({ email: DEMO_EMAIL });
  if (user) {
    console.log(`Demo user ${DEMO_EMAIL} already exists — refreshing sample records...`);
    await Promise.all([
      Note.deleteMany({ user: user._id }),
      WorkSession.deleteMany({ user: user._id }),
      Workout.deleteMany({ user: user._id }),
      Activity.deleteMany({ user: user._id }),
    ]);
  } else {
    user = await User.create({
      name: 'Demo User',
      email: DEMO_EMAIL,
      password: DEMO_PASSWORD,
    });
  }

  const notes = await Note.insertMany([
    {
      user: user._id,
      title: 'Weekly Focus Priorities',
      content: '1. Finish REST API tests\n2. Review system design notes\n3. Complete 4 gym sessions',
      category: 'Work',
      tags: ['planning', 'focus'],
      isPinned: true,
    },
    {
      user: user._id,
      title: 'MongoDB Indexing Cheat Sheet',
      content: 'Use compound indexes matching equality + sort fields for fast dashboard queries.',
      category: 'Study',
      tags: ['mongodb', 'database'],
      isPinned: false,
    },
    {
      user: user._id,
      title: 'Grocery & Meal Prep List',
      content: 'Oats, eggs, chicken breast, Greek yogurt, spinach, brown rice, almonds.',
      category: 'Health',
      tags: ['fitness', 'meals'],
      isPinned: false,
    },
  ]);

  const sessionsData = [
    { description: 'PMS Backend API Refactor', category: 'Coding', mins: 120, ago: 0 },
    { description: 'Data Structures Practice', category: 'Study', mins: 75, ago: 1 },
    { description: 'Portfolio UI Polish', category: 'Project', mins: 95, ago: 2 },
    { description: 'Docker & CI Pipeline', category: 'Coding', mins: 60, ago: 3 },
    { description: 'Personal Budget Review', category: 'Personal', mins: 45, ago: 4 },
    { description: 'System Design Reading', category: 'Study', mins: 90, ago: 5 },
  ];

  const sessions = await WorkSession.insertMany(
    sessionsData.map((s) => {
      const startTime = daysAgo(s.ago, 9);
      const durationSeconds = s.mins * 60;
      return {
        user: user._id,
        description: s.description,
        category: s.category,
        status: 'completed',
        startTime,
        endTime: new Date(startTime.getTime() + durationSeconds * 1000),
        accumulatedSeconds: durationSeconds,
        durationSeconds,
        lastResumedAt: null,
      };
    })
  );

  const workouts = await Workout.insertMany([
    {
      user: user._id,
      exerciseName: 'Bench Press',
      category: 'Chest',
      sets: 4,
      reps: 8,
      weightKg: 70,
      durationMinutes: 40,
      caloriesBurned: 240,
      workoutDate: daysAgo(0, 18),
    },
    {
      user: user._id,
      exerciseName: 'Barbell Squat',
      category: 'Legs',
      sets: 4,
      reps: 6,
      weightKg: 100,
      durationMinutes: 50,
      caloriesBurned: 340,
      workoutDate: daysAgo(2, 18),
    },
    {
      user: user._id,
      exerciseName: 'Pull-Ups',
      category: 'Back',
      sets: 3,
      reps: 10,
      weightKg: 0,
      durationMinutes: 30,
      caloriesBurned: 190,
      workoutDate: daysAgo(4, 18),
    },
    {
      user: user._id,
      exerciseName: 'Treadmill Run',
      category: 'Cardio',
      sets: 1,
      reps: 1,
      weightKg: 0,
      durationMinutes: 35,
      caloriesBurned: 360,
      workoutDate: daysAgo(5, 7),
    },
  ]);

  await Activity.insertMany([
    ...notes.map((n) => ({
      user: user._id,
      type: 'note',
      action: 'created',
      title: n.title,
      description: `Created a ${n.category} note`,
      referenceId: n._id,
      occurredAt: n.createdAt || new Date(),
    })),
    ...sessions.map((s) => ({
      user: user._id,
      type: 'work',
      action: 'completed',
      title: s.description,
      description: `Completed ${Math.round(s.durationSeconds / 60)}m of ${s.category}`,
      referenceId: s._id,
      occurredAt: s.startTime,
    })),
    ...workouts.map((w) => ({
      user: user._id,
      type: 'gym',
      action: 'logged',
      title: w.exerciseName,
      description: `${w.sets}×${w.reps}${w.weightKg ? ` @ ${w.weightKg}kg` : ''} · ${w.durationMinutes} min`,
      referenceId: w._id,
      occurredAt: w.workoutDate,
    })),
  ]);

  console.log('\nSeed complete!');
  console.log(`  Email:    ${DEMO_EMAIL}`);
  console.log(`  Password: ${DEMO_PASSWORD}`);
  await mongoose.disconnect();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
