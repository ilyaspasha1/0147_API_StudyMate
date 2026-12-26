const { User } = require('../models');
const AppError = require('../utils/AppError');
const asyncHandler = require('../utils/asyncHandler');
const { verifyAccessToken } = require('../utils/token');

function extractBearerToken(req) {
  const authHeader = req.headers.authorization;
  if (!authHeader || typeof authHeader !== 'string') {
    return null;
  }
  const parts = authHeader.trim().split(/\s+/);
  if (parts.length !== 2 || parts[0] !== 'Bearer' || !parts[1]) {
    return null;
  }
  return parts[1];
}

const authenticate = asyncHandler(async (req, res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    throw new AppError('Authentication token is required', 401);
  }

  let payload;
  try {
    payload = verifyAccessToken(token);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Access token has expired', 401);
    }
    throw new AppError('Invalid access token', 401);
  }

  if (!payload || payload.type !== 'access' || !payload.sub) {
    throw new AppError('Invalid access token', 401);
  }

  const user = await User.findByPk(payload.sub);
  if (!user) {
    throw new AppError('Authenticated account no longer exists', 401);
  }

  if (user.accountStatus !== 'ACTIVE') {
    throw new AppError('Your account has been deactivated. Please contact an administrator.', 403);
  }

  req.user = user;
  req.tokenPayload = payload;
  next();
});

const optionalAuthenticate = asyncHandler(async (req, res, next) => {
  const token = extractBearerToken(req);
  if (!token) {
    return next();
  }
  try {
    const payload = verifyAccessToken(token);
    if (payload && payload.type === 'access' && payload.sub) {
      const user = await User.findByPk(payload.sub);
      if (user) {
        req.user = user;
      }
    }
  } catch {
    // Ignore invalid/expired token for optional authentication
  }
  return next();
});

function requireRole(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Authentication required', 401));
    }
    if (!allowedRoles.includes(req.user.role)) {
      return next(new AppError('You do not have permission to access this resource', 403));
    }
    return next();
  };
}

module.exports = {
  authenticate,
  optionalAuthenticate,
  requireRole,
  extractBearerToken,
};
