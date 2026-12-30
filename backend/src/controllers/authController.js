const jwt = require('jsonwebtoken');
const User = require('../models/User');
const { Document } = require('../models/Document');
const Picture = require('../models/Picture');
const { Note } = require('../models/Note');
const { WorkSession } = require('../models/WorkSession');
const { Workout } = require('../models/Workout');
const { Activity } = require('../models/Activity');
const { Habit } = require('../models/Habit');
const { Expense } = require('../models/Expense');
const { Task } = require('../models/Task');
const { Problem } = require('../models/Problem');
const { deleteFile } = require('../config/storage');
const env = require('../config/env');
const { AppError, asyncHandler } = require('../middleware/errorHandler');

const signToken = (userId) =>
  jwt.sign({ id: userId }, env.jwtSecret, { expiresIn: env.jwtExpiresIn });

const register = asyncHandler(async (req, res) => {
  const { name, email, password } = req.body;

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) {
    throw new AppError('An account with this email already exists.', 409);
  }

  const user = await User.create({ name, email, password });
  const token = signToken(user._id);

  res.status(201).json({
    success: true,
    message: 'Account created successfully.',
    token,
    user: user.toJSON(),
  });
});

const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email: email.toLowerCase() }).select('+password');
  if (!user) {
    throw new AppError('Invalid email or password.', 401);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Invalid email or password.', 401);
  }

  const token = signToken(user._id);

  res.json({
    success: true,
    message: 'Logged in successfully.',
    token,
    user: user.toJSON(),
  });
});

const getMe = asyncHandler(async (req, res) => {
  res.json({
    success: true,
    user: req.user,
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const { name } = req.body;
  const user = await User.findByIdAndUpdate(
    req.user._id,
    { name },
    { new: true, runValidators: true }
  );

  res.json({
    success: true,
    message: 'Profile updated successfully.',
    user,
  });
});

const changePassword = asyncHandler(async (req, res) => {
  const { currentPassword, newPassword } = req.body;

  const user = await User.findById(req.user._id).select('+password');
  if (!user) {
    throw new AppError('User account not found.', 404);
  }

  const isMatch = await user.comparePassword(currentPassword);
  if (!isMatch) {
    throw new AppError('Current password is incorrect.', 401);
  }

  if (currentPassword === newPassword) {
    throw new AppError('New password must be different from your current password.', 400);
  }

  user.password = newPassword;
  await user.save();

  res.json({
    success: true,
    message: 'Password updated successfully.',
  });
});

const deleteAccount = asyncHandler(async (req, res) => {
  const { password } = req.body;
  const userId = req.user._id;

  const user = await User.findById(userId).select('+password');
  if (!user) {
    throw new AppError('User account not found.', 404);
  }

  const isMatch = await user.comparePassword(password);
  if (!isMatch) {
    throw new AppError('Password is incorrect. Account was not deleted.', 401);
  }

  // Delete all stored documents and pictures first
  const [docs, pics] = await Promise.all([
    Document.find({ user: userId }).select('storageProvider storageKey resourceType'),
    Picture.find({ user: userId }).select('storageProvider storageKey resourceType'),
  ]);

  await Promise.allSettled([...docs.map((d) => deleteFile(d)), ...pics.map((p) => deleteFile(p))]);

  await Promise.all([
    Document.deleteMany({ user: userId }),
    Picture.deleteMany({ user: userId }),
    Note.deleteMany({ user: userId }),
    WorkSession.deleteMany({ user: userId }),
    Workout.deleteMany({ user: userId }),
    Activity.deleteMany({ user: userId }),
    Habit.deleteMany({ user: userId }),
    Expense.deleteMany({ user: userId }),
    Task.deleteMany({ user: userId }),
    Problem.deleteMany({ user: userId }),
    User.findByIdAndDelete(userId),
  ]);

  res.json({
    success: true,
    message: 'Account and all personal data deleted permanently.',
  });
});

module.exports = { register, login, getMe, updateProfile, changePassword, deleteAccount };
