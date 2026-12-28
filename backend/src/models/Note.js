const mongoose = require('mongoose');

const NOTE_CATEGORIES = ['Personal', 'Study', 'Work', 'Ideas', 'Health', 'Finance', 'Other'];

const noteSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Note title is required'],
      trim: true,
      maxlength: [180, 'Title cannot exceed 180 characters'],
    },
    content: {
      type: String,
      required: [true, 'Note content is required'],
      maxlength: [20000, 'Content cannot exceed 20,000 characters'],
    },
    category: {
      type: String,
      enum: NOTE_CATEGORIES,
      default: 'Personal',
      index: true,
    },
    tags: {
      type: [String],
      default: [],
      set: (tags) =>
        [...new Set((tags || []).map((t) => String(t).trim().toLowerCase()).filter(Boolean))].slice(
          0,
          12
        ),
    },
    isPinned: {
      type: Boolean,
      default: false,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

noteSchema.index({ user: 1, isPinned: -1, updatedAt: -1 });

module.exports = {
  Note: mongoose.model('Note', noteSchema),
  NOTE_CATEGORIES,
};
