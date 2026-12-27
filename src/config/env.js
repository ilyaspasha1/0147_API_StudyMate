const path = require('path');
const dotenv = require('dotenv');

dotenv.config({ path: path.resolve(__dirname, '..', '..', '.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const isProduction = nodeEnv === 'production';
const isTest = nodeEnv === 'test';

function parseCorsOrigins(rawOrigin) {
  if (!rawOrigin || rawOrigin.trim() === '*') {
    return '*';
  }
  return rawOrigin
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

function parseTrustProxy(rawValue) {
  if (rawValue === undefined || rawValue === null) {
    return false;
  }
  const trimmed = String(rawValue).trim();
  if (trimmed === '' || trimmed.toLowerCase() === 'false' || trimmed === '0') {
    return false;
  }
  if (trimmed.toLowerCase() === 'true') {
    return true;
  }
  if (/^\d+$/.test(trimmed)) {
    return Number.parseInt(trimmed, 10);
  }
  return trimmed;
}

function parseOptionalBoolean(rawValue) {
  if (rawValue === undefined || rawValue === null) {
    return undefined;
  }
  const normalized = String(rawValue).trim().toLowerCase();
  if (normalized === '') {
    return undefined;
  }
  if (normalized === 'true' || normalized === '1') {
    return true;
  }
  if (normalized === 'false' || normalized === '0') {
    return false;
  }
  return undefined;
}

function isLoopbackHost(host) {
  const normalized = String(host || '').trim().toLowerCase();
  return normalized === '127.0.0.1' || normalized === 'localhost' || normalized === '::1';
}

const env = {
  nodeEnv,
  isProduction,
  isTest,
  port: Number.parseInt(process.env.PORT || '3000', 10),
  trustProxy: parseTrustProxy(process.env.TRUST_PROXY),
  db: {
    host: process.env.DB_HOST || '127.0.0.1',
    port: Number.parseInt(process.env.DB_PORT || '3306', 10),
    name: process.env.DB_NAME || 'studymate_db',
    testName: process.env.DB_TEST_NAME || 'studymate_test',
    user: process.env.DB_USER || 'root',
    password: process.env.DB_PASSWORD !== undefined ? process.env.DB_PASSWORD : '',
    ssl: parseOptionalBoolean(process.env.DB_SSL) === true,
    sslRejectUnauthorized: parseOptionalBoolean(process.env.DB_SSL_REJECT_UNAUTHORIZED) !== false,
    sslCa: process.env.DB_SSL_CA ? process.env.DB_SSL_CA.trim() : '',
    allowPublicKeyRetrieval: parseOptionalBoolean(process.env.DB_ALLOW_PUBLIC_KEY_RETRIEVAL),
  },
  jwt: {
    accessSecret: process.env.JWT_ACCESS_SECRET || '',
    refreshSecret: process.env.JWT_REFRESH_SECRET || '',
    accessExpiresIn: process.env.JWT_ACCESS_EXPIRES_IN || '15m',
    refreshExpiresIn: process.env.JWT_REFRESH_EXPIRES_IN || '7d',
  },
  bcryptSaltRounds: Number.parseInt(process.env.BCRYPT_SALT_ROUNDS || '10', 10),
  corsOrigin: parseCorsOrigins(process.env.CORS_ORIGIN),
  adminSeed: {
    name: process.env.ADMIN_NAME || 'StudyMate Admin',
    email: process.env.ADMIN_EMAIL || 'admin@studymate.local',
    password: process.env.ADMIN_PASSWORD || '',
  },
};

function validateRequiredEnv() {
  const missing = [];
  if (!env.jwt.accessSecret) missing.push('JWT_ACCESS_SECRET');
  if (!env.jwt.refreshSecret) missing.push('JWT_REFRESH_SECRET');
  if (isProduction && !env.db.user) missing.push('DB_USER');

  if (missing.length > 0) {
    throw new Error(
      `Missing required environment variables: ${missing.join(', ')}. Check your .env file.`
    );
  }
}

module.exports = { env, validateRequiredEnv, parseTrustProxy, isLoopbackHost };
