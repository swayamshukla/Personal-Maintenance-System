const {
  Problem,
  PLATFORMS,
  DIFFICULTIES,
  STATUSES,
  LANGUAGES,
} = require('../models/Problem');
const { AppError, asyncHandler } = require('../middleware/errorHandler');
const { logActivity } = require('../utils/activityLogger');
const { escapeRegex, parseTagsInput } = require('../utils/helpers');

const listProblems = asyncHandler(async (req, res) => {
  const {
    platform = '',
    difficulty = '',
    status = '',
    language = '',
    topic = '',
    search = '',
  } = req.query;
  const userId = req.user._id;
  const query = { user: userId };

  if (platform && platform !== 'All' && PLATFORMS.includes(platform)) {
    query.platform = platform;
  }
  if (difficulty && difficulty !== 'All' && DIFFICULTIES.includes(difficulty)) {
    query.difficulty = difficulty;
  }
  if (status && status !== 'All' && STATUSES.includes(status)) {
    query.status = status;
  }
  if (language && language !== 'All' && LANGUAGES.includes(language)) {
    query.language = language;
  }
  if (topic && topic.trim()) {
    query.topics = topic.trim().toLowerCase();
  }
  if (search.trim()) {
    const rx = new RegExp(escapeRegex(search.trim()), 'i');
    query.$or = [
      { title: rx },
      { problemId: rx },
      { notes: rx },
      { code: rx },
      { topics: rx },
    ];
  }

  const [problems, allUserProblems, allTopics] = await Promise.all([
    Problem.find(query).sort({ solvedAt: -1, createdAt: -1 }),
    Problem.find({ user: userId }).select('platform difficulty status language'),
    Problem.distinct('topics', { user: userId }),
  ]);

  const stats = {
    total: allUserProblems.length,
    leetcode: 0,
    codeforces: 0,
    other: 0,
    solved: 0,
    attempted: 0,
    revisit: 0,
    easy: 0,
    medium: 0,
    hard: 0,
  };

  for (const p of allUserProblems) {
    if (p.platform === 'LeetCode') stats.leetcode += 1;
    else if (p.platform === 'Codeforces') stats.codeforces += 1;
    else stats.other += 1;

    if (p.status === 'Solved') stats.solved += 1;
    else if (p.status === 'Attempted') stats.attempted += 1;
    else if (p.status === 'Revisit') stats.revisit += 1;

    if (p.difficulty === 'Easy') stats.easy += 1;
    else if (p.difficulty === 'Medium') stats.medium += 1;
    else if (p.difficulty === 'Hard') stats.hard += 1;
  }

  res.json({
    success: true,
    count: problems.length,
    stats,
    topics: allTopics.filter(Boolean).sort((a, b) => a.localeCompare(b)),
    problems,
  });
});

const createProblem = asyncHandler(async (req, res) => {
  const {
    platform = 'LeetCode',
    problemId = '',
    title,
    problemUrl = '',
    difficulty = 'Medium',
    rating = null,
    status = 'Solved',
    language = 'C++',
    topics = [],
    timeComplexity = '',
    spaceComplexity = '',
    code = '',
    notes = '',
    solvedAt,
  } = req.body;

  const problem = await Problem.create({
    user: req.user._id,
    platform,
    problemId: problemId.trim(),
    title: title.trim(),
    problemUrl: problemUrl.trim(),
    difficulty,
    rating: rating === '' || rating === null || rating === undefined ? null : Number(rating),
    status,
    language,
    topics: parseTagsInput(topics),
    timeComplexity: timeComplexity.trim(),
    spaceComplexity: spaceComplexity.trim(),
    code,
    notes,
    solvedAt: solvedAt ? new Date(solvedAt) : new Date(),
  });

  await logActivity({
    userId: req.user._id,
    type: 'problem',
    action: problem.status === 'Solved' ? 'solved' : 'saved',
    title: `${problem.problemId ? `${problem.problemId}. ` : ''}${problem.title}`,
    description: `${problem.platform} · ${problem.language}${
      problem.rating ? ` · ${problem.rating}` : ` · ${problem.difficulty}`
    }`,
    referenceId: problem._id,
    occurredAt: problem.solvedAt,
  });

  res.status(201).json({
    success: true,
    message: 'Problem solution saved!',
    problem,
  });
});

const updateProblem = asyncHandler(async (req, res) => {
  const problem = await Problem.findOne({ _id: req.params.id, user: req.user._id });
  if (!problem) throw new AppError('Problem entry not found.', 404);

  const stringFields = [
    'problemId',
    'title',
    'problemUrl',
    'timeComplexity',
    'spaceComplexity',
    'code',
    'notes',
  ];
  for (const field of stringFields) {
    if (req.body[field] !== undefined) {
      problem[field] = ['code', 'notes'].includes(field)
        ? String(req.body[field])
        : String(req.body[field]).trim();
    }
  }

  if (req.body.platform !== undefined && PLATFORMS.includes(req.body.platform)) {
    problem.platform = req.body.platform;
  }
  if (req.body.difficulty !== undefined && DIFFICULTIES.includes(req.body.difficulty)) {
    problem.difficulty = req.body.difficulty;
  }
  if (req.body.status !== undefined && STATUSES.includes(req.body.status)) {
    problem.status = req.body.status;
  }
  if (req.body.language !== undefined && LANGUAGES.includes(req.body.language)) {
    problem.language = req.body.language;
  }
  if (req.body.rating !== undefined) {
    problem.rating =
      req.body.rating === '' || req.body.rating === null ? null : Number(req.body.rating);
  }
  if (req.body.topics !== undefined) {
    problem.topics = parseTagsInput(req.body.topics);
  }
  if (req.body.solvedAt !== undefined && req.body.solvedAt) {
    problem.solvedAt = new Date(req.body.solvedAt);
  }

  await problem.save();

  res.json({
    success: true,
    message: 'Problem updated!',
    problem,
  });
});

const deleteProblem = asyncHandler(async (req, res) => {
  const problem = await Problem.findOneAndDelete({ _id: req.params.id, user: req.user._id });
  if (!problem) throw new AppError('Problem entry not found.', 404);

  res.json({
    success: true,
    message: 'Problem deleted.',
  });
});

module.exports = {
  listProblems,
  createProblem,
  updateProblem,
  deleteProblem,
};
