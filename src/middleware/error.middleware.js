const {
  ValidationError,
  UniqueConstraintError,
  ForeignKeyConstraintError,
  DatabaseError,
} = require('sequelize');
const { JsonWebTokenError, TokenExpiredError } = require('jsonwebtoken');
const AppError = require('../utils/AppError');
const { sendError } = require('../utils/apiResponse');
const { env } = require('../config/env');

function notFoundHandler(req, res) {
  return sendError(res, {
    statusCode: 404,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

// eslint-disable-next-line no-unused-vars
function errorHandler(err, req, res, next) {
  if (err instanceof AppError) {
    return sendError(res, {
      statusCode: err.statusCode,
      message: err.message,
      errors: err.errors,
      data: err.data,
    });
  }

  if (err instanceof SyntaxError && err.status === 400 && 'body' in err) {
    return sendError(res, {
      statusCode: 400,
      message: 'Malformed JSON payload',
    });
  }

  if (err instanceof TokenExpiredError) {
    return sendError(res, {
      statusCode: 401,
      message: 'Token has expired',
    });
  }

  if (err instanceof JsonWebTokenError) {
    return sendError(res, {
      statusCode: 401,
      message: 'Invalid authentication token',
    });
  }

  if (err instanceof UniqueConstraintError) {
    const errors = (err.errors || []).map((item) => ({
      field: item.path,
      message: `${item.path} already exists`,
    }));
    return sendError(res, {
      statusCode: 409,
      message: 'A record with the same unique value already exists',
      errors: errors.length > 0 ? errors : null,
    });
  }

  if (err instanceof ForeignKeyConstraintError) {
    return sendError(res, {
      statusCode: 409,
      message: 'Operation violates a related record constraint',
    });
  }

  if (err instanceof ValidationError) {
    const errors = (err.errors || []).map((item) => ({
      field: item.path,
      message: item.message,
    }));
    return sendError(res, {
      statusCode: 400,
      message: 'Database validation error',
      errors: errors.length > 0 ? errors : null,
    });
  }

  if (err instanceof DatabaseError) {
    if (!env.isProduction && !env.isTest) {
      console.error('[db-error]', err.message);
    }
    return sendError(res, {
      statusCode: 500,
      message: 'A database error occurred',
    });
  }

  if (err && err.type === 'entity.too.large') {
    return sendError(res, {
      statusCode: 413,
      message: 'Request payload exceeds the maximum allowed size',
    });
  }

  if (!env.isProduction && !env.isTest) {
    console.error('[unhandled-error]', err);
  }

  return sendError(res, {
    statusCode: 500,
    message: 'Internal server error',
  });
}

module.exports = { notFoundHandler, errorHandler };
