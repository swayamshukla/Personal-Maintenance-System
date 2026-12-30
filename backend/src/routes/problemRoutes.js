const express = require('express');
const { z } = require('zod');
const {
  listProblems,
  createProblem,
  updateProblem,
  deleteProblem,
} = require('../controllers/problemController');
const { protect } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { PLATFORMS, DIFFICULTIES, STATUSES, LANGUAGES } = require('../models/Problem');

const router = express.Router();

const topicsField = z.union([z.array(z.string()), z.string()]).optional();

const createSchema = z.object({
  platform: z.enum(PLATFORMS).optional(),
  problemId: z.string().trim().max(40).optional(),
  title: z.string().trim().min(1, 'Problem title is required').max(180),
  problemUrl: z.string().trim().max(500).optional(),
  difficulty: z.enum(DIFFICULTIES).optional(),
  rating: z.union([z.coerce.number().min(0).max(4500), z.literal(''), z.null()]).optional(),
  status: z.enum(STATUSES).optional(),
  language: z.enum(LANGUAGES).optional(),
  topics: topicsField,
  timeComplexity: z.string().trim().max(60).optional(),
  spaceComplexity: z.string().trim().max(60).optional(),
  code: z.string().max(50000).optional(),
  notes: z.string().max(15000).optional(),
  solvedAt: z.string().optional(),
});

const updateSchema = createSchema.partial();

router.use(protect);

router.get('/', listProblems);
router.post('/', validateBody(createSchema), createProblem);
router.put('/:id', validateBody(updateSchema), updateProblem);
router.delete('/:id', deleteProblem);

module.exports = router;
