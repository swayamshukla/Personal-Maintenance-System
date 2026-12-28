const mongoose = require('mongoose');

const HABIT_CATEGORIES = ['Health', 'Fitness', 'Learning', 'Productivity', 'Mindfulness', 'Personal'];

const habitSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Habit title is required'],
      trim: true,
      maxlength: [100, 'Title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [300, 'Description cannot exceed 300 characters'],
    },
    category: {
      type: String,
      enum: HABIT_CATEGORIES,
      default: 'Health',
      index: true,
    },
    color: {
      type: String,
      default: '#6366f1',
      match: [/^#[0-9a-fA-F]{6}$/, 'Color must be a valid hex code'],
    },
    targetPerWeek: {
      type: Number,
      default: 7,
      min: 1,
      max: 7,
    },
    completedDates: {
      type: [String], // YYYY-MM-DD keys
      default: [],
    },
    isArchived: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: true,
  }
);

habitSchema.index({ user: 1, isArchived: 1, createdAt: -1 });

module.exports = {
  Habit: mongoose.model('Habit', habitSchema),
  HABIT_CATEGORIES,
};
