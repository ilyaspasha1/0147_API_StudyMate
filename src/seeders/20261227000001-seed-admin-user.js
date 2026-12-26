'use strict';

const bcrypt = require('bcryptjs');
const { env } = require('../config/env');
const { normalizeEmail } = require('../utils/email');

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    const adminEmail = normalizeEmail(env.adminSeed.email);
    const adminName = env.adminSeed.name.trim();
    const adminPassword = env.adminSeed.password;

    if (!adminPassword) {
      throw new Error(
        'ADMIN_PASSWORD environment variable is required to seed the initial Admin account.'
      );
    }

    const existing = await queryInterface.sequelize.query(
      'SELECT id FROM users WHERE email = :email LIMIT 1',
      {
        replacements: { email: adminEmail },
        type: Sequelize.QueryTypes.SELECT,
      }
    );

    if (existing.length > 0) {
      console.log(`[seed] Admin account "${adminEmail}" already exists. Skipping.`);
      return;
    }

    const passwordHash = await bcrypt.hash(adminPassword, env.bcryptSaltRounds);
    const now = new Date();

    await queryInterface.bulkInsert('users', [
      {
        name: adminName,
        email: adminEmail,
        passwordHash,
        role: 'ADMIN',
        accountStatus: 'ACTIVE',
        createdAt: now,
        updatedAt: now,
      },
    ]);

    console.log(`[seed] Seeded initial Admin account "${adminEmail}".`);
  },

  async down(queryInterface) {
    const adminEmail = normalizeEmail(env.adminSeed.email);
    await queryInterface.bulkDelete('users', {
      email: adminEmail,
      role: 'ADMIN',
    });
  },
};
