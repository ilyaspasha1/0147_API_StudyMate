const { Op } = require('sequelize');
const { sequelize, User, RefreshToken } = require('../models');
const AppError = require('../utils/AppError');
const { hashPassword, comparePassword } = require('../utils/password');
const {
  generateAccessToken,
  generateRefreshToken,
  verifyRefreshToken,
  hashToken,
} = require('../utils/token');
const { normalizeEmail } = require('../utils/email');

async function issueTokenPair(user, transaction = undefined) {
  const accessToken = generateAccessToken(user);
  const { token: refreshToken, expiresAt } = generateRefreshToken(user);
  await RefreshToken.create(
    {
      userId: user.id,
      tokenHash: hashToken(refreshToken),
      expiresAt,
      revokedAt: null,
    },
    { transaction }
  );
  return { accessToken, refreshToken };
}

async function revokeAllUserRefreshTokens(userId, transaction = undefined) {
  await RefreshToken.update(
    { revokedAt: new Date() },
    {
      where: {
        userId,
        revokedAt: null,
      },
      transaction,
    }
  );
}

async function registerStudent({ name, email, password, role }) {
  if (role !== undefined && String(role).toUpperCase() !== 'STUDENT') {
    throw new AppError('Public registration cannot assign a non-Student role', 403);
  }

  const normalizedEmail = normalizeEmail(email);
  const existing = await User.findOne({ where: { email: normalizedEmail } });
  if (existing) {
    throw new AppError('Email address is already registered', 409);
  }

  const passwordHash = await hashPassword(password);

  return sequelize.transaction(async (transaction) => {
    const user = await User.create(
      {
        name: name.trim(),
        email: normalizedEmail,
        passwordHash,
        role: 'STUDENT',
        accountStatus: 'ACTIVE',
      },
      { transaction }
    );

    const tokens = await issueTokenPair(user, transaction);
    return {
      user: user.toSafeJSON(),
      ...tokens,
    };
  });
}

async function loginUser({ email, password }) {
  const normalizedEmail = normalizeEmail(email);
  const user = await User.scope('withPassword').findOne({
    where: { email: normalizedEmail },
  });

  if (!user) {
    throw new AppError('Invalid email or password', 401);
  }

  const isPasswordValid = await comparePassword(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new AppError('Invalid email or password', 401);
  }

  if (user.accountStatus !== 'ACTIVE') {
    throw new AppError('Your account has been deactivated. Please contact an administrator.', 403);
  }

  const tokens = await issueTokenPair(user);
  return {
    user: user.toSafeJSON(),
    ...tokens,
  };
}

async function refreshSession({ refreshToken }) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshToken);
  } catch (err) {
    if (err.name === 'TokenExpiredError') {
      throw new AppError('Refresh token has expired. Please log in again.', 401);
    }
    throw new AppError('Invalid refresh token', 401);
  }

  if (!payload || payload.type !== 'refresh' || !payload.sub) {
    throw new AppError('Invalid refresh token', 401);
  }

  const tokenHash = hashToken(refreshToken);

  const result = await sequelize.transaction(async (transaction) => {
    const storedToken = await RefreshToken.findOne({
      where: {
        tokenHash,
        userId: payload.sub,
      },
      transaction,
      lock: transaction.LOCK.UPDATE,
    });

    if (!storedToken || storedToken.revokedAt !== null) {
      throw new AppError('Refresh token is invalid or has been revoked', 401);
    }

    if (new Date(storedToken.expiresAt).getTime() <= Date.now()) {
      throw new AppError('Refresh token has expired. Please log in again.', 401);
    }

    const user = await User.findByPk(payload.sub, { transaction });
    if (!user) {
      throw new AppError('Account no longer exists', 401);
    }

    if (user.accountStatus !== 'ACTIVE') {
      await revokeAllUserRefreshTokens(user.id, transaction);
      return { deactivated: true };
    }

    storedToken.revokedAt = new Date();
    await storedToken.save({ transaction });

    const tokens = await issueTokenPair(user, transaction);
    return {
      deactivated: false,
      payload: {
        user: user.toSafeJSON(),
        ...tokens,
      },
    };
  });

  if (result.deactivated) {
    throw new AppError('Your account has been deactivated. Please contact an administrator.', 403);
  }

  return result.payload;
}

async function logoutSession({ refreshToken, allDevices, user }) {
  if (allDevices && user) {
    await revokeAllUserRefreshTokens(user.id);
    return { revokedAll: true };
  }

  if (refreshToken) {
    const tokenHash = hashToken(refreshToken);
    await RefreshToken.update(
      { revokedAt: new Date() },
      {
        where: {
          tokenHash,
          revokedAt: null,
          ...(user ? { userId: user.id } : {}),
        },
      }
    );
  } else if (user) {
    await RefreshToken.update(
      { revokedAt: new Date() },
      {
        where: {
          userId: user.id,
          revokedAt: null,
          expiresAt: { [Op.gt]: new Date() },
        },
      }
    );
  }

  return { revokedAll: Boolean(allDevices) };
}

async function getProfile(userId) {
  const user = await User.findByPk(userId);
  if (!user) {
    throw new AppError('User profile not found', 404);
  }
  return user.toSafeJSON();
}

async function updateProfile(userId, { name, currentPassword, newPassword }) {
  return sequelize.transaction(async (transaction) => {
    const user = await User.scope('withPassword').findByPk(userId, { transaction });
    if (!user) {
      throw new AppError('User profile not found', 404);
    }

    if (name !== undefined) {
      user.name = name.trim();
    }

    let passwordChanged = false;
    if (newPassword !== undefined) {
      if (!currentPassword) {
        throw new AppError('Current password is required to set a new password', 400);
      }
      const matches = await comparePassword(currentPassword, user.passwordHash);
      if (!matches) {
        throw new AppError('Current password is incorrect', 400);
      }
      user.passwordHash = await hashPassword(newPassword);
      passwordChanged = true;
    }

    await user.save({ transaction });

    if (passwordChanged) {
      await revokeAllUserRefreshTokens(user.id, transaction);
    }

    return user.toSafeJSON();
  });
}

module.exports = {
  registerStudent,
  loginUser,
  refreshSession,
  logoutSession,
  getProfile,
  updateProfile,
  revokeAllUserRefreshTokens,
};
