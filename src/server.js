const { env, validateRequiredEnv } = require('./config/env');
const { sequelize } = require('./models');
const app = require('./app');

let server;

async function startServer() {
  validateRequiredEnv();
  await sequelize.authenticate();
  console.log(`[db] Connected to MySQL/MariaDB database "${sequelize.config.database}"`);

  server = app.listen(env.port, () => {
    console.log(`[server] StudyMate API listening on http://localhost:${env.port}/api (${env.nodeEnv})`);
  });
}

async function shutdown(signal) {
  console.log(`[server] Received ${signal}. Shutting down gracefully...`);
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
  await sequelize.close();
  process.exit(0);
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

startServer().catch((err) => {
  console.error('[server] Failed to start:', err.message);
  process.exit(1);
});
