const connectDB = require('./config/db');
const env = require('./config/env');
const { isCloudinaryEnabled } = require('./config/storage');
const app = require('./app');

const start = async () => {
  await connectDB();

  const server = app.listen(env.port, () => {
    console.log(
      `PMS API running on http://localhost:${env.port} (${env.nodeEnv}, storage: ${
        isCloudinaryEnabled ? 'cloudinary' : 'local'
      })`
    );
  });

  const shutdown = () => {
    server.close(() => {
      console.log('Server shut down gracefully.');
      process.exit(0);
    });
  };

  process.on('SIGINT', shutdown);
  process.on('SIGTERM', shutdown);
};

start();
