const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const { env } = require('./config/env');
const apiRoutes = require('./routes');
const { notFoundHandler, errorHandler } = require('./middleware/error.middleware');
const { sendError } = require('./utils/apiResponse');

function createApp(customEnv = env) {
  const app = express();

  app.disable('x-powered-by');
  app.set('trust proxy', customEnv.trustProxy);

  // Security headers
  app.use(helmet());

  // CORS configuration
  app.use(
    cors({
      origin: customEnv.corsOrigin,
      methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
      allowedHeaders: ['Content-Type', 'Authorization'],
    })
  );

  // Request body limits
  app.use(express.json({ limit: '1mb' }));
  app.use(express.urlencoded({ extended: true, limit: '1mb' }));

  // Development HTTP logging (never logs bodies or Authorization headers)
  if (customEnv.nodeEnv === 'development') {
    app.use(morgan('dev'));
  }

  // Rate limiters (disabled during automated tests)
  const apiRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 300,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => customEnv.isTest,
    handler: (req, res) =>
      sendError(res, {
        statusCode: 429,
        message: 'Too many requests. Please try again later.',
      }),
  });

  const authRateLimiter = rateLimit({
    windowMs: 15 * 60 * 1000,
    max: 30,
    standardHeaders: true,
    legacyHeaders: false,
    skip: () => customEnv.isTest,
    handler: (req, res) =>
      sendError(res, {
        statusCode: 429,
        message: 'Too many authentication attempts. Please try again later.',
      }),
  });

  app.use('/api/auth', authRateLimiter);
  app.use('/api', apiRateLimiter, apiRoutes);

  // 404 & centralized error handling
  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

const app = createApp(env);
app.createApp = createApp;

module.exports = app;
