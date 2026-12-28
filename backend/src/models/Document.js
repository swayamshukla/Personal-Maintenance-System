const mongoose = require('mongoose');

const DOCUMENT_CATEGORIES = ['Personal', 'Academic', 'Professional', 'Financial', 'Other'];

const documentSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Document title is required'],
      trim: true,
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
    category: {
      type: String,
      enum: DOCUMENT_CATEGORIES,
      default: 'Other',
      index: true,
    },
    originalName: {
      type: String,
      required: true,
    },
    mimeType: {
      type: String,
      required: true,
    },
    size: {
      type: Number,
      required: true,
    },
    storageProvider: {
      type: String,
      enum: ['local', 'cloudinary'],
      default: 'local',
    },
    storageKey: {
      type: String,
      required: true,
    },
    fileUrl: {
      type: String,
      default: '',
    },
    resourceType: {
      type: String,
      default: 'raw',
    },
    uploadDate: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

documentSchema.index({ user: 1, createdAt: -1 });

module.exports = {
  Document: mongoose.model('Document', documentSchema),
  DOCUMENT_CATEGORIES,
};
