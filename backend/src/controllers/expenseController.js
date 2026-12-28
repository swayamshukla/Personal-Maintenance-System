const { Expense, EXPENSE_CATEGORIES } = require('../models/Expense');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { logActivity } = require('../utils/activityLogger');
const { escapeRegex } = require('../utils/helpers');

const listExpenses = asyncHandler(async (req, res) => {
  const { type = '', category = '', search = '', month = '' } = req.query;
  const userId = req.user._id;
  const query = { user: userId };

  if (type === 'expense' || type === 'income') {
    query.type = type;
  }
  if (category && category !== 'All' && EXPENSE_CATEGORIES.includes(category)) {
    query.category = category;
  }
  if (search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [{ title: rx }, { notes: rx }, { category: rx }];
  }
  if (month && /^\d{4}-\d{2}$/.test(month)) {
    const [y, m] = month.split('-').map(Number);
    const start = new Date(y, m - 1, 1, 0, 0, 0, 0);
    const end = new Date(y, m, 0, 23, 59, 59, 999);
    query.date = { $gte: start, $lte: end };
  }

  const [expenses, allUserExpenses] = await Promise.all([
    Expense.find(query).sort({ date: -1, createdAt: -1 }),
    Expense.find({ user: userId }).sort({ date: 1 }),
  ]);

  let totalIncome = 0;
  let totalExpense = 0;
  const expenseByCategory = {};
  const monthlyMap = new Map();

  // Build last 6 months buckets
  const now = new Date();
  for (let i = 5; i >= 0; i -= 1) {
    const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const label = d.toLocaleDateString('en-US', { month: 'short' });
    monthlyMap.set(key, { month: key, label, income: 0, expense: 0 });
  }

  for (const item of allUserExpenses) {
    const amt = Number(item.amount) || 0;
    const d = new Date(item.date);
    const mKey = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
    const bucket = monthlyMap.get(mKey);

    if (item.type === 'income') {
      totalIncome += amt;
      if (bucket) bucket.income = Number((bucket.income + amt).toFixed(2));
    } else {
      totalExpense += amt;
      expenseByCategory[item.category] = Number(
        ((expenseByCategory[item.category] || 0) + amt).toFixed(2)
      );
      if (bucket) bucket.expense = Number((bucket.expense + amt).toFixed(2));
    }
  }

  const categoryChart = Object.entries(expenseByCategory)
    .map(([name, amount]) => ({ name, amount }))
    .sort((a, b) => b.amount - a.amount);

  res.json({
    success: true,
    categories: EXPENSE_CATEGORIES,
    stats: {
      totalIncome: Number(totalIncome.toFixed(2)),
      totalExpense: Number(totalExpense.toFixed(2)),
      balance: Number((totalIncome - totalExpense).toFixed(2)),
      count: expenses.length,
    },
    categoryChart,
    monthlyChart: Array.from(monthlyMap.values()),
    expenses,
  });
});

const createExpense = asyncHandler(async (req, res) => {
  const { title, amount, type = 'expense', category = 'Other', notes = '', date } = req.body;

  const entry = await Expense.create({
    user: req.user._id,
    title: title.trim(),
    amount: Number(amount),
    type,
    category: EXPENSE_CATEGORIES.includes(category) ? category : 'Other',
    notes: notes.trim(),
    date: date ? new Date(date) : new Date(),
  });

  await logActivity({
    userId: req.user._id,
    type: 'expense',
    action: entry.type === 'income' ? 'earned' : 'spent',
    title: entry.title,
    description: `${entry.type === 'income' ? '+' : '-'}${entry.amount.toFixed(2)} · ${entry.category}`,
    referenceId: entry._id,
    occurredAt: entry.date,
  });

  res.status(201).json({
    success: true,
    message: `${entry.type === 'income' ? 'Income' : 'Expense'} added.`,
    expense: entry,
  });
});

const updateExpense = asyncHandler(async (req, res) => {
  const entry = await Expense.findOne({ _id: req.params.id, user: req.user._id });
  if (!entry) throw new AppError('Record not found.', 404);

  const { title, amount, type, category, notes, date } = req.body;
  if (title !== undefined) entry.title = title.trim();
  if (amount !== undefined) entry.amount = Number(amount);
  if (type === 'expense' || type === 'income') entry.type = type;
  if (category !== undefined && EXPENSE_CATEGORIES.includes(category)) entry.category = category;
  if (notes !== undefined) entry.notes = notes.trim();
  if (date !== undefined) entry.date = new Date(date);

  await entry.save();

  res.json({
    success: true,
    message: 'Record updated.',
    expense: entry,
  });
});

const deleteExpense = asyncHandler(async (req, res) => {
  const entry = await Expense.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!entry) throw new AppError('Record not found.', 404);

  res.json({
    success: true,
    message: 'Record deleted.',
  });
});

module.exports = {
  listExpenses,
  createExpense,
  updateExpense,
  deleteExpense,
};
