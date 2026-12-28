const multer = require('multer');
const path = require('path');
const { AppError } = require('./errorHandler');

const DOC_ALLOWED_EXT = new Set(['.pdf', '.docx', '.pptx']);
const DOC_ALLOWED_MIME = new Set([
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'application/vnd.openxmlformats-officedocument.presentationml.presentation',
  'application/octet-stream', // fallback when OS sends generic MIME; ext check still guards it
]);

const IMG_ALLOWED_EXT = new Set(['.jpg', '.jpeg', '.png', '.webp', '.gif']);
const IMG_ALLOWED_MIME = new Set([
  'image/jpeg',
  'image/png',
  'image/webp',
  'image/gif',
]);

const memoryStorage = multer.memoryStorage();

const uploadDocument = multer({
  storage: memoryStorage,
  limits: {
    fileSize: 20 * 1024 * 1024, // 20 MB per document
    files: 1,
  },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!DOC_ALLOWED_EXT.has(ext) || !DOC_ALLOWED_MIME.has(file.mimetype)) {
      return cb(
        new AppError('Only PDF, DOCX, and PPTX documents are allowed.', 400),
        false
      );
    }
    cb(null, true);
  },
});

const uploadPictures = multer({
  storage: memoryStorage,
  limits: {
    fileSize: 10 * 1024 * 1024, // 10 MB per image
    files: 10,
  },
  fileFilter(_req, file, cb) {
    const ext = path.extname(file.originalname || '').toLowerCase();
    if (!IMG_ALLOWED_EXT.has(ext) || !IMG_ALLOWED_MIME.has(file.mimetype)) {
      return cb(
        new AppError('Only JPG, JPEG, PNG, WEBP, and GIF images are allowed.', 400),
        false
      );
    }
    cb(null, true);
  },
});

module.exports = { uploadDocument, uploadPictures };
