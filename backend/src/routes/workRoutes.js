const express = require('express');
const { z } = require('zod');
const {
  getActiveSession,
  startSession,
  pauseSession,
  resumeSession,
  updateSessionDetails,
  stopSession,
  addManualSession,
  getWorkHistoryAndStats,
  deleteSession,
} = require('../controllers/workController');
const { protect } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { WORK_CATEGORIES } = require('../models/WorkSession');

const router = express.Router();

const startSchema = z.object({
  description: z.string().trim().max(300).optional(),
  category: z.enum(WORK_CATEGORIES).optional(),
});

const detailsSchema = z.object({
  description: z.string().trim().max(300).optional(),
  category: z.enum(WORK_CATEGORIES).optional(),
});

const manualSchema = z.object({
  description: z.string().trim().min(1, 'Description is required').max(300),
  category: z.enum(WORK_CATEGORIES).optional(),
  durationMinutes: z.coerce.number().min(1, 'Duration must be at least 1 minute').max(1440),
  sessionDate: z.string().optional(),
});

router.use(protect);

router.get('/active', getActiveSession);
router.get('/history', getWorkHistoryAndStats);
router.post('/start', validateBody(startSchema), startSession);
router.post('/manual', validateBody(manualSchema), addManualSession);
router.patch('/:id/pause', pauseSession);
router.patch('/:id/resume', resumeSession);
router.patch('/:id', validateBody(detailsSchema), updateSessionDetails);
router.post('/:id/stop', validateBody(detailsSchema), stopSession);
router.delete('/:id', deleteSession);

module.exports = router;
