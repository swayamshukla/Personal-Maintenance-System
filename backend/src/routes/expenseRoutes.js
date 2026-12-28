const express = require('express');
const { z } = require('zod');
const {
  listExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
} = require('../controllers/expenseController');
const { protect } = require('../middleware/auth');
const { validateBody } = require('../middleware/validate');
const { EXPENSE_CATEGORIES } = require('../models/Expense');

const router = express.Router();

const createSchema = z.object({
  title: z.string().trim().min(1, 'Title is required').max(140),
  amount: z.coerce.number().positive('Amount must be greater than zero').max(100000000),
  type: z.enum(['expense', 'income']).optional(),
  category: z.enum(EXPENSE_CATEGORIES).optional(),
  notes: z.string().trim().max(400).optional(),
  date: z.string().optional(),
});

const updateSchema = createSchema.partial();

router.use(protect);

router.get('/', listExpenses);
router.post('/', validateBody(createSchema), createExpense);
router.put('/:id', validateBody(updateSchema), updateExpense);
router.delete('/:id', deleteExpense);

module.exports = router;
