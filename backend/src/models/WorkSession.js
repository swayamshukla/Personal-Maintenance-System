const mongoose = require('mongoose');

const WORK_CATEGORIES = ['Study', 'Coding', 'Project', 'Personal', 'Other'];

const workSessionSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    description: {
      type: String,
      trim: true,
      default: 'Focused Work Session',
      maxlength: [300, 'Description cannot exceed 300 characters'],
    },
    category: {
      type: String,
      enum: WORK_CATEGORIES,
      default: 'Study',
      index: true,
    },
    status: {
      type: String,
      enum: ['running', 'paused', 'completed'],
      default: 'running',
      index: true,
    },
    startTime: {
      type: Date,
      required: true,
      default: Date.now,
    },
    lastResumedAt: {
      type: Date,
      default: Date.now,
    },
    accumulatedSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
    endTime: {
      type: Date,
      default: null,
    },
    durationSeconds: {
      type: Number,
      default: 0,
      min: 0,
    },
  },
  {
    timestamps: true,
  }
);

workSessionSchema.index({ user: 1, status: 1 });
workSessionSchema.index({ user: 1, startTime: -1 });

module.exports = {
  WorkSession: mongoose.model('WorkSession', workSessionSchema),
  WORK_CATEGORIES,
};
