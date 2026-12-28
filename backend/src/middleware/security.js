/**
 * Recursively strips MongoDB operator keys (starting with '$' or containing '.')
 * from user-supplied request objects to mitigate NoSQL injection attacks.
 */
const sanitizeObject = (value) => {
  if (!value || typeof value !== 'object') return value;
  if (Array.isArray(value)) {
    return value.map((item) => sanitizeObject(item));
  }
  const clean = {};
  for (const [key, val] of Object.entries(value)) {
    if (key.startsWith('$') || key.includes('.')) {
      continue;
    }
    clean[key] = sanitizeObject(val);
  }
  return clean;
};

const mongoSanitize = (req, _res, next) => {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  if (req.query && typeof req.query === 'object') {
    req.query = sanitizeObject(req.query);
  }
  next();
};

module.exports = { sanitizeObject, mongoSanitize };
