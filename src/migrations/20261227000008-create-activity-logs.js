'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('activity_logs', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      actorUserId: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'RESTRICT',
      },
      actionType: {
        type: Sequelize.STRING(60),
        allowNull: false,
      },
      targetType: {
        type: Sequelize.ENUM('USER', 'COURSE', 'ASSIGNMENT'),
        allowNull: false,
      },
      targetId: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: false,
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('activity_logs', ['actorUserId'], { name: 'idx_activity_logs_actor_user_id' });
    await queryInterface.addIndex('activity_logs', ['targetType'], { name: 'idx_activity_logs_target_type' });
    await queryInterface.addIndex('activity_logs', ['createdAt'], { name: 'idx_activity_logs_created_at' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('activity_logs');
  },
};
