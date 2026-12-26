module.exports = (sequelize, DataTypes) => {
  const Assignment = sequelize.define(
    'Assignment',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
      },
      userId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },
      courseId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },
      title: {
        type: DataTypes.STRING(200),
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: null,
      },
      dueDate: {
        type: DataTypes.DATE,
        allowNull: false,
      },
      status: {
        type: DataTypes.ENUM('Planned', 'In Progress', 'Completed'),
        allowNull: false,
        defaultValue: 'Planned',
      },
      attachmentRef: {
        type: DataTypes.STRING(500),
        allowNull: true,
        defaultValue: null,
      },
    },
    {
      tableName: 'assignments',
      timestamps: true,
    }
  );

  Assignment.associate = (models) => {
    Assignment.belongsTo(models.User, { foreignKey: 'userId', as: 'owner' });
    Assignment.belongsTo(models.Course, { foreignKey: 'courseId', as: 'course' });
  };

  return Assignment;
};
