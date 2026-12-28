const express = require('express');
const { z } = require('zod');
const {
  getActiveSession,
  startSession,
  pauseSession,
  resumeSession,
  updateSessionDetails,
  stopSession,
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

router.use(protect);

router.get('/active', getActiveSession);
router.get('/history', getWorkHistoryAndStats);
router.post('/start', validateBody(startSchema), startSession);
router.patch('/:id/pause', pauseSession);
router.patch('/:id/resume', resumeSession);
router.patch('/:id', validateBody(detailsSchema), updateSessionDetails);
router.post('/:id/stop', validateBody(detailsSchema), stopSession);
router.delete('/:id', deleteSession);

module.exports = router;
