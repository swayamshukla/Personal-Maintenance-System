const mongoose = require('mongoose');

const EXPENSE_CATEGORIES = [
  'Food',
  'Transport',
  'Bills',
  'Shopping',
  'Education',
  'Health',
  'Entertainment',
  'Salary',
  'Freelance',
  'Investment',
  'Other',
];

const expenseSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Title is required'],
      trim: true,
      maxlength: [140, 'Title cannot exceed 140 characters'],
    },
    amount: {
      type: Number,
      required: [true, 'Amount is required'],
      min: [0.01, 'Amount must be greater than zero'],
      max: [100000000, 'Amount is too large'],
    },
    type: {
      type: String,
      enum: ['expense', 'income'],
      default: 'expense',
      index: true,
    },
    category: {
      type: String,
      enum: EXPENSE_CATEGORIES,
      default: 'Other',
      index: true,
    },
    notes: {
      type: String,
      trim: true,
      default: '',
      maxlength: [400, 'Notes cannot exceed 400 characters'],
    },
    date: {
      type: Date,
      required: true,
      default: Date.now,
      index: true,
    },
  },
  {
    timestamps: true,
  }
);

expenseSchema.index({ user: 1, date: -1 });

module.exports = {
  Expense: mongoose.model('Expense', expenseSchema),
  EXPENSE_CATEGORIES,
};
