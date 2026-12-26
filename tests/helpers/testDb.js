const { sequelize, User } = require('../../src/models');
const { env } = require('../../src/config/env');
const { hashPassword } = require('../../src/utils/password');

const TABLES_TO_CLEAR = [
  'activity_logs',
  'resources',
  'study_schedules',
  'notes',
  'assignments',
  'courses',
  'refresh_tokens',
  'users',
];

async function resetTestDatabase() {
  if (sequelize.config.database !== env.db.testName) {
    throw new Error(
      `Refusing to truncate non-test database "${sequelize.config.database}" (expected "${env.db.testName}")`
    );
  }

  await sequelize.query('SET FOREIGN_KEY_CHECKS = 0');
  try {
    for (const table of TABLES_TO_CLEAR) {
      await sequelize.query(`TRUNCATE TABLE \`${table}\``);
    }
  } finally {
    await sequelize.query('SET FOREIGN_KEY_CHECKS = 1');
  }
}

async function createAdminUser({
  name = 'Test Admin',
  email = 'admin.test@studymate.local',
  password = 'Password123',
} = {}) {
  const passwordHash = await hashPassword(password);
  const user = await User.create({
    name,
    email,
    passwordHash,
    role: 'ADMIN',
    accountStatus: 'ACTIVE',
  });
  return { user, password };
}

async function registerStudent(request, app, {
  name = 'Student One',
  email = 'student1@studymate.local',
  password = 'Password123',
} = {}) {
  const res = await request(app).post('/api/auth/register').send({
    name,
    email,
    password,
  });
  if (res.status !== 201) {
    throw new Error(`Expected 201 registering test student, got ${res.status}: ${JSON.stringify(res.body)}`);
  }
  return res.body.data;
}

async function closeTestDatabase() {
  await sequelize.close();
}

module.exports = {
  resetTestDatabase,
  createAdminUser,
  registerStudent,
  closeTestDatabase,
};
