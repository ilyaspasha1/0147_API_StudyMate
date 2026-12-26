const mysql = require('mysql2/promise');
const { env } = require('../config/env');

async function initDatabase({ targetDbName } = {}) {
  const useTest = process.argv.includes('--test') || process.env.NODE_ENV === 'test';
  const dbName = targetDbName || (useTest ? env.db.testName : env.db.name);

  if (!/^[a-zA-Z0-9_]+$/.test(dbName)) {
    throw new Error(`Invalid database name: "${dbName}". Only alphanumeric characters and underscores are allowed.`);
  }

  const connection = await mysql.createConnection({
    host: env.db.host,
    port: env.db.port,
    user: env.db.user,
    password: env.db.password,
  });

  try {
    await connection.query(
      `CREATE DATABASE IF NOT EXISTS \`${dbName}\` CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;`
    );
    console.log(`[db:init] Database "${dbName}" is ready (created if missing).`);
  } finally {
    await connection.end();
  }
}

if (require.main === module) {
  initDatabase().catch((err) => {
    console.error('[db:init] Failed:', err.message);
    process.exit(1);
  });
}

module.exports = initDatabase;
