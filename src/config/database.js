const fs = require('fs');
const path = require('path');
const { env, isLoopbackHost } = require('./env');

const sslCaContent =
  env.db.ssl && env.db.sslCa
    ? fs.readFileSync(path.resolve(env.db.sslCa), 'utf8')
    : null;

function buildDialectOptions(envName) {
  const dialectOptions = {
    charset: 'utf8mb4',
    dateStrings: false,
  };

  if (env.db.ssl) {
    const sslOptions = {
      rejectUnauthorized: env.db.sslRejectUnauthorized,
    };
    if (sslCaContent) {
      sslOptions.ca = sslCaContent;
    }
    dialectOptions.ssl = sslOptions;
    return dialectOptions;
  }

  const allowPublicKeyRetrieval =
    env.db.allowPublicKeyRetrieval !== undefined
      ? env.db.allowPublicKeyRetrieval
      : envName !== 'production' && isLoopbackHost(env.db.host);

  if (allowPublicKeyRetrieval) {
    dialectOptions.allowPublicKeyRetrieval = true;
  }

  return dialectOptions;
}

const sharedOptions = {
  host: env.db.host,
  port: env.db.port,
  dialect: 'mysql',
  define: {
    charset: 'utf8mb4',
    collate: 'utf8mb4_unicode_ci',
  },
  pool: {
    max: 10,
    min: 0,
    acquire: 30000,
    idle: 10000,
  },
  timezone: '+00:00',
};

module.exports = {
  development: {
    username: env.db.user,
    password: env.db.password,
    database: env.db.name,
    ...sharedOptions,
    dialectOptions: buildDialectOptions('development'),
    logging: false,
  },
  test: {
    username: env.db.user,
    password: env.db.password,
    database: env.db.testName,
    ...sharedOptions,
    dialectOptions: buildDialectOptions('test'),
    logging: false,
  },
  production: {
    username: env.db.user,
    password: env.db.password,
    database: env.db.name,
    ...sharedOptions,
    dialectOptions: buildDialectOptions('production'),
    logging: false,
  },
};
