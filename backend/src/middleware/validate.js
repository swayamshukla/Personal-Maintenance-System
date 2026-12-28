const { AppError } = require('./errorHandler');

const validateBody = (schema) => (req, _res, next) => {
  const result = schema.safeParse(req.body);
  if (!result.success) {
    const msg = result.error.issues
      .map((issue) => `${issue.path.length ? `${issue.path.join('.')}: ` : ''}${issue.message}`)
      .join('. ');
    return next(new AppError(msg || 'Invalid input data', 400));
  }
  req.body = result.data;
  next();
};

module.exports = { validateBody };
