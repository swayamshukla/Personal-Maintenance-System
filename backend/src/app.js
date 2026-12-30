const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const env = require('./config/env');
const { isCloudinaryEnabled } = require('./config/storage');
const { notFound, errorHandler } = require('./middleware/errorHandler');

const authRoutes = require('./routes/authRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const documentRoutes = require('./routes/documentRoutes');
const pictureRoutes = require('./routes/pictureRoutes');
const noteRoutes = require('./routes/noteRoutes');
const workRoutes = require('./routes/workRoutes');
const workoutRoutes = require('./routes/workoutRoutes');
const activityRoutes = require('./routes/activityRoutes');
const habitRoutes = require('./routes/habitRoutes');
const expenseRoutes = require('./routes/expenseRoutes');
const searchRoutes = require('./routes/searchRoutes');
const taskRoutes = require('./routes/taskRoutes');
const exportRoutes = require('./routes/exportRoutes');
const problemRoutes = require('./routes/problemRoutes');
const { mongoSanitize } = require('./middleware/security');

const app = express();

// Security headers
app.use(
  helmet({
    crossOriginResourcePolicy: { policy: 'cross-origin' },
  })
);

// CORS
const allowedOrigins = env.clientUrl.split(',').map((o) => o.trim());
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || allowedOrigins.includes(origin) || env.nodeEnv === 'development') {
        return callback(null, true);
      }
      return callback(new Error('Not allowed by CORS'));
    },
    credentials: true,
    exposedHeaders: ['Content-Disposition'],
  })
);

// Logging
if (env.nodeEnv !== 'test') {
  app.use(morgan(env.nodeEnv === 'production' ? 'combined' : 'dev'));
}

// Body parsers
app.use(express.json({ limit: '2mb' }));
app.use(express.urlencoded({ extended: true, limit: '2mb' }));
app.use(mongoSanitize);

// Rate limiting on auth endpoints
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 60,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Too many requests. Please try again shortly.' },
});

// Health check
app.get('/api/health', (_req, res) => {
  res.json({
    success: true,
    status: 'ok',
    service: 'Personal Maintenance System API',
    storage: isCloudinaryEnabled ? 'cloudinary' : 'local',
    timestamp: new Date().toISOString(),
  });
});

// API Routes
app.use('/api/auth', authLimiter, authRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/documents', documentRoutes);
app.use('/api/pictures', pictureRoutes);
app.use('/api/notes', noteRoutes);
app.use('/api/work', workRoutes);
app.use('/api/workouts', workoutRoutes);
app.use('/api/activities', activityRoutes);
app.use('/api/habits', habitRoutes);
app.use('/api/expenses', expenseRoutes);
app.use('/api/search', searchRoutes);
app.use('/api/tasks', taskRoutes);
app.use('/api/export', exportRoutes);
app.use('/api/problems', problemRoutes);

// 404 & Central Error Handler
app.use(notFound);
app.use(errorHandler);

module.exports = app;
