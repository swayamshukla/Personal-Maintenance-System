const mongoose = require('mongoose');

const ACTIVITY_TYPES = [
  'document',
  'picture',
  'note',
  'work',
  'gym',
  'habit',
  'expense',
  'task',
  'problem',
];

const activitySchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    type: {
      type: String,
      enum: ACTIVITY_TYPES,
      required: true,
      index: true,
    },
    action: {
      type: String,
      required: true,
      trim: true,
      maxlength: 60,
    },
    title: {
      type: String,
      required: true,
      trim: true,
      maxlength: 200,
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: 500,
    },
    referenceId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    meta: {
      type: mongoose.Schema.Types.Mixed,
      default: {},
    },
    occurredAt: {
      type: Date,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

activitySchema.index({ user: 1, occurredAt: -1 });
activitySchema.index({ user: 1, type: 1, occurredAt: -1 });

module.exports = {
  Activity: mongoose.model('Activity', activitySchema),
  ACTIVITY_TYPES,
};
