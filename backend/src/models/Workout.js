const mongoose = require('mongoose');

const WORKOUT_CATEGORIES = [
  'Strength',
  'Cardio',
  'Chest',
  'Back',
  'Legs',
  'Shoulders',
  'Arms',
  'Core',
  'Flexibility',
  'Other',
];

const workoutSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    exerciseName: {
      type: String,
      required: [true, 'Exercise name is required'],
      trim: true,
      maxlength: [120, 'Exercise name cannot exceed 120 characters'],
    },
    category: {
      type: String,
      enum: WORKOUT_CATEGORIES,
      default: 'Strength',
      index: true,
    },
    sets: {
      type: Number,
      required: [true, 'Sets count is required'],
      min: [1, 'Sets must be at least 1'],
      max: [100, 'Sets cannot exceed 100'],
    },
    reps: {
      type: Number,
      required: [true, 'Repetitions count is required'],
      min: [1, 'Reps must be at least 1'],
      max: [1000, 'Reps cannot exceed 1000'],
    },
    weightKg: {
      type: Number,
      default: 0,
      min: [0, 'Weight cannot be negative'],
      max: [1000, 'Weight seems too high'],
    },
    durationMinutes: {
      type: Number,
      required: [true, 'Duration is required'],
      min: [1, 'Duration must be at least 1 minute'],
      max: [600, 'Duration cannot exceed 600 minutes'],
    },
    caloriesBurned: {
      type: Number,
      default: null,
      min: [0, 'Calories cannot be negative'],
      max: [10000, 'Calories seems too high'],
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Notes cannot exceed 500 characters'],
    },
    workoutDate: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

workoutSchema.index({ user: 1, workoutDate: -1 });

module.exports = {
  Workout: mongoose.model('Workout', workoutSchema),
  WORKOUT_CATEGORIES,
};
