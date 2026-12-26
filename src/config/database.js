const { env } = require('./env');

const sharedOptions = {
  host: env.db.host,
  port: env.db.port,
  dialect: 'mysql',
  dialectOptions: {
    charset: 'utf8mb4',
    dateStrings: false,
  },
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
    logging: false,
  },
  test: {
    username: env.db.user,
    password: env.db.password,
    database: env.db.testName,
    ...sharedOptions,
    logging: false,
  },
  production: {
    username: env.db.user,
    password: env.db.password,
    database: env.db.name,
    ...sharedOptions,
    logging: false,
  },
};
