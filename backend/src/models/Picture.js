const mongoose = require('mongoose');

const pictureSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Picture title is required'],
      trim: true,
      maxlength: [160, 'Title cannot exceed 160 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [500, 'Description cannot exceed 500 characters'],
    },
    album: {
      type: String,
      trim: true,
      default: 'General',
      maxlength: [60, 'Album name cannot exceed 60 characters'],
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
      default: 'image',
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

pictureSchema.index({ user: 1, createdAt: -1 });

module.exports = mongoose.model('Picture', pictureSchema);
