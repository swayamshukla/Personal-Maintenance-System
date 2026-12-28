const express = require('express');
const { z } = require('zod');
const {
  listNotes,
  createNote,
  updateNote,
  togglePinNote,
  deleteNote,
} = require('../controllers/noteController');
const { protect } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { NOTE_CATEGORIES } = require('../models/Note');

const router = express.Router();

const tagsField = z.union([z.array(z.string()), z.string()]).optional();

const createNoteSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(180),
  content: z.string().min(1, 'Content is required').max(20000),
  category: z.enum(NOTE_CATEGORIES).optional(),
  tags: tagsField,
  isPinned: z.boolean().optional(),
});

const updateNoteSchema = z.object({
  title: z.string().trim().min(1).max(180).optional(),
  content: z.string().min(1).max(20000).optional(),
  category: z.enum(NOTE_CATEGORIES).optional(),
  tags: tagsField,
  isPinned: z.boolean().optional(),
});

router.use(protect);

router.get('/', listNotes);
router.post('/', validateBody(createNoteSchema), createNote);
router.put('/:id', validateBody(updateNoteSchema), updateNote);
router.patch('/:id/pin', togglePinNote);
router.delete('/:id', deleteNote);

module.exports = router;
