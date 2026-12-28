const { Note, NOTE_CATEGORIES } = require('../models/Note');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { logActivity } = require('../utils/activityLogger');
const { escapeRegex, parseTagsInput } = require('../utils/helpers');

const listNotes = asyncHandler(async (req, res) => {
  const { search = '', category = '', tag = '', pinned = '' } = req.query;
  const query = { user: req.user._id };

  if (category && category !== 'All') {
    query.category = category;
  }

  if (tag && tag.trim()) {
    query.tags = tag.trim().toLowerCase();
  }

  if (pinned === 'true') {
    query.isPinned = true;
  }

  if (search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [{ title: rx }, { content: rx }, { tags: rx }];
  }

  const [notes, allTags] = await Promise.all([
    Note.find(query).sort({ isPinned: -1, updatedAt: -1 }),
    Note.distinct('tags', { user: req.user._id }),
  ]);

  res.json({
    success: true,
    count: notes.length,
    categories: NOTE_CATEGORIES,
    tags: allTags.filter(Boolean).sort((a, b) => a.localeCompare(b)),
    notes,
  });
});

const createNote = asyncHandler(async (req, res) => {
  const { title, content, category = 'Personal', tags = [], isPinned = false } = req.body;

  const note = await Note.create({
    user: req.user._id,
    title: title.trim(),
    content,
    category: NOTE_CATEGORIES.includes(category) ? category : 'Personal',
    tags: parseTagsInput(tags),
    isPinned: Boolean(isPinned),
  });

  await logActivity({
    userId: req.user._id,
    type: 'note',
    action: 'created',
    title: note.title,
    description: `Created a ${note.category} note`,
    referenceId: note._id,
    meta: { category: note.category, tags: note.tags },
  });

  res.status(201).json({
    success: true,
    message: 'Note created successfully.',
    note,
  });
});

const updateNote = asyncHandler(async (req, res) => {
  const note = await Note.findOne({ _id: req.params.id, user: req.user._id });
  if (!note) {
    throw new AppError('Note not found.', 404);
  }

  const { title, content, category, tags, isPinned } = req.body;
  if (title !== undefined) note.title = title.trim();
  if (content !== undefined) note.content = content;
  if (category !== undefined && NOTE_CATEGORIES.includes(category)) note.category = category;
  if (tags !== undefined) note.tags = parseTagsInput(tags);
  if (isPinned !== undefined) note.isPinned = Boolean(isPinned);

  await note.save();

  res.json({
    success: true,
    message: 'Note updated successfully.',
    note,
  });
});

const togglePinNote = asyncHandler(async (req, res) => {
  const note = await Note.findOne({ _id: req.params.id, user: req.user._id });
  if (!note) {
    throw new AppError('Note not found.', 404);
  }

  note.isPinned = !note.isPinned;
  await note.save();

  res.json({
    success: true,
    message: note.isPinned ? 'Note pinned.' : 'Note unpinned.',
    note,
  });
});

const deleteNote = asyncHandler(async (req, res) => {
  const note = await Note.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!note) {
    throw new AppError('Note not found.', 404);
  }

  res.json({
    success: true,
    message: 'Note deleted successfully.',
  });
});

module.exports = {
  listNotes,
  createNote,
  updateNote,
  togglePinNote,
  deleteNote,
};
