const fs = require('fs');
const { Document, DOCUMENT_CATEGORIES } = require('../models/Document');
const { saveFile, deleteFile, resolveLocalPath } = require('../config/storage');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { logActivity } = require('../utils/activityLogger');
const { escapeRegex } = require('../utils/helpers');

const listDocuments = asyncHandler(async (req, res) => {
  const { search = '', category = '' } = req.query;
  const query = { user: req.user._id };

  if (category && category !== 'All') {
    query.category = category;
  }

  if (search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [{ title: rx }, { description: rx }, { originalName: rx }];
  }

  const documents = await Document.find(query).sort({ uploadDate: -1, createdAt: -1 });

  res.json({
    success: true,
    count: documents.length,
    categories: DOCUMENT_CATEGORIES,
    documents,
  });
});

const uploadNewDocument = asyncHandler(async (req, res) => {
  if (!req.file) {
    throw new AppError('Please select a document file to upload (PDF, DOCX, PPTX).', 400);
  }

  const { title, description = '', category = 'Other', uploadDate } = req.body;
  const safeCategory = DOCUMENT_CATEGORIES.includes(category) ? category : 'Other';
  const stored = await saveFile(req.file, 'documents', 'raw');

  const doc = await Document.create({
    user: req.user._id,
    title: (title || req.file.originalname).trim(),
    description: description.trim(),
    category: safeCategory,
    originalName: req.file.originalname,
    mimeType: req.file.mimetype,
    size: req.file.size,
    storageProvider: stored.storageProvider,
    storageKey: stored.storageKey,
    fileUrl: stored.fileUrl,
    resourceType: stored.resourceType,
    uploadDate: uploadDate ? new Date(uploadDate) : new Date(),
  });

  await logActivity({
    userId: req.user._id,
    type: 'document',
    action: 'uploaded',
    title: doc.title,
    description: `Uploaded ${doc.category} document (${doc.originalName})`,
    referenceId: doc._id,
    meta: { category: doc.category, size: doc.size, originalName: doc.originalName },
    occurredAt: doc.uploadDate,
  });

  res.status(201).json({
    success: true,
    message: 'Document uploaded successfully.',
    document: doc,
  });
});

const updateDocument = asyncHandler(async (req, res) => {
  const { title, description, category } = req.body;
  const doc = await Document.findOne({ _id: req.params.id, user: req.user._id });
  if (!doc) {
    throw new AppError('Document not found.', 404);
  }

  if (title !== undefined) doc.title = title.trim();
  if (description !== undefined) doc.description = description.trim();
  if (category !== undefined && DOCUMENT_CATEGORIES.includes(category)) {
    doc.category = category;
  }

  await doc.save();

  res.json({
    success: true,
    message: 'Document updated successfully.',
    document: doc,
  });
});

const serveDocumentFile = asyncHandler(async (req, res) => {
  const doc = await Document.findOne({ _id: req.params.id, user: req.user._id });
  if (!doc) {
    throw new AppError('Document not found.', 404);
  }

  const download = req.query.download === 'true';

  if (doc.storageProvider === 'cloudinary' && doc.fileUrl) {
    return res.redirect(doc.fileUrl);
  }

  const filePath = resolveLocalPath(doc.storageKey);
  if (!fs.existsSync(filePath)) {
    throw new AppError('Stored file not found on server.', 404);
  }

  const safeFilename = doc.originalName.replace(/["\r\n]/g, '_');
  res.setHeader('Content-Type', doc.mimeType || 'application/octet-stream');
  res.setHeader(
    'Content-Disposition',
    `${download ? 'attachment' : 'inline'}; filename="${safeFilename}"`
  );
  res.sendFile(filePath);
});

const deleteDocument = asyncHandler(async (req, res) => {
  const doc = await Document.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!doc) {
    throw new AppError('Document not found.', 404);
  }

  await deleteFile(doc);

  res.json({
    success: true,
    message: 'Document deleted successfully.',
  });
});

module.exports = {
  listDocuments,
  uploadNewDocument,
  updateDocument,
  serveDocumentFile,
  deleteDocument,
};
