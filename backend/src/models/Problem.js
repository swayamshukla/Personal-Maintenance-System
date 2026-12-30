const mongoose = require('mongoose');

const PLATFORMS = ['LeetCode', 'Codeforces', 'Other'];
const DIFFICULTIES = ['Easy', 'Medium', 'Hard', 'Unrated'];
const STATUSES = ['Solved', 'Attempted', 'Revisit'];
const LANGUAGES = ['C++', 'Java', 'Python', 'JavaScript', 'TypeScript', 'C', 'Go', 'Rust', 'Other'];

const problemSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    platform: {
      type: String,
      enum: PLATFORMS,
      default: 'LeetCode',
      index: true,
    },
    problemId: {
      type: String,
      trim: true,
      default: '',
      maxlength: [40, 'Problem ID cannot exceed 40 characters'],
    },
    title: {
      type: String,
      required: [true, 'Problem title is required'],
      trim: true,
      maxlength: [180, 'Title cannot exceed 180 characters'],
    },
    problemUrl: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'URL cannot exceed 500 characters'],
    },
    difficulty: {
      type: String,
      enum: DIFFICULTIES,
      default: 'Medium',
      index: true,
    },
    rating: {
      type: Number,
      default: null,
      min: [0, 'Rating cannot be negative'],
      max: [4500, 'Rating seems too high'],
    },
    status: {
      type: String,
      enum: STATUSES,
      default: 'Solved',
      index: true,
    },
    language: {
      type: String,
      enum: LANGUAGES,
      default: 'C++',
    },
    topics: {
      type: [String],
      default: [],
      set: (tags) =>
        [...new Set((tags || []).map((t) => String(t).trim().toLowerCase()).filter(Boolean))].slice(
          0,
          12
        ),
    },
    timeComplexity: {
      type: String,
      trim: true,
      default: '',
      maxlength: 60,
    },
    spaceComplexity: {
      type: String,
      trim: true,
      default: '',
      maxlength: 60,
    },
    code: {
      type: String,
      default: '',
      maxlength: [50000, 'Code cannot exceed 50,000 characters'],
    },
    notes: {
      type: String,
      default: '',
      maxlength: [15000, 'Notes cannot exceed 15,000 characters'],
    },
    solvedAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

problemSchema.index({ user: 1, platform: 1, solvedAt: -1 });

module.exports = {
  Problem: mongoose.model('Problem', problemSchema),
  PLATFORMS,
  DIFFICULTIES,
  STATUSES,
  LANGUAGES,
};
