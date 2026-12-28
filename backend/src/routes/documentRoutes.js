const express = require('express');
const { z } = require('zod');
const {
  listDocuments,
  uploadNewDocument,
  updateDocument,
  serveDocumentFile,
  deleteDocument,
} = require('../controllers/documentController');
const { protect } = require('../middleware/auth');
const { uploadDocument } = require('../middleware/upload');
const { validateBody } = require('../middleware/validate');
const { DOCUMENT_CATEGORIES } = require('../models/Document');

const router = express.Router();

const updateDocSchema = z.object({
  title: z.string().trim().min(1).max(160).optional(),
  description: z.string().trim().max(1000).optional(),
  category: z.enum(DOCUMENT_CATEGORIES).optional(),
});

router.use(protect);

router.get('/', listDocuments);
router.post('/', uploadDocument.single('file'), uploadNewDocument);
router.get('/:id/file', serveDocumentFile);
router.put('/:id', validateBody(updateDocSchema), updateDocument);
router.delete('/:id', deleteDocument);

module.exports = router;
