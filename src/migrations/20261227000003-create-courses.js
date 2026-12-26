'use strict';

/** @type {import('sequelize-cli').Migration} */
module.exports = {
  async up(queryInterface, Sequelize) {
    await queryInterface.createTable('courses', {
      id: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        autoIncrement: true,
        primaryKey: true,
      },
      userId: {
        type: Sequelize.INTEGER.UNSIGNED,
        allowNull: false,
        references: {
          model: 'users',
          key: 'id',
        },
        onUpdate: 'CASCADE',
        onDelete: 'CASCADE',
      },
      courseName: {
        type: Sequelize.STRING(150),
        allowNull: false,
      },
      courseCode: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      lecturer: {
        type: Sequelize.STRING(120),
        allowNull: true,
        defaultValue: '',
      },
      semester: {
        type: Sequelize.STRING(50),
        allowNull: false,
      },
      description: {
        type: Sequelize.TEXT,
        allowNull: true,
        defaultValue: null,
      },
      createdAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
      updatedAt: {
        type: Sequelize.DATE,
        allowNull: false,
        defaultValue: Sequelize.literal('CURRENT_TIMESTAMP'),
      },
    });

    await queryInterface.addIndex('courses', ['userId'], { name: 'idx_courses_user_id' });
    await queryInterface.addIndex('courses', ['courseCode'], { name: 'idx_courses_course_code' });
    await queryInterface.addIndex('courses', ['courseName'], { name: 'idx_courses_course_name' });
  },

  async down(queryInterface) {
    await queryInterface.dropTable('courses');
  },
};
