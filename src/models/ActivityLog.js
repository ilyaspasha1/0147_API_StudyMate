module.exports = (sequelize, DataTypes) => {
  const ActivityLog = sequelize.define(
    'ActivityLog',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
      },
      actorUserId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },
      actionType: {
        type: DataTypes.STRING(60),
        allowNull: false,
      },
      targetType: {
        type: DataTypes.ENUM('USER', 'COURSE', 'ASSIGNMENT'),
        allowNull: false,
      },
      targetId: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: false,
      },
      createdAt: {
        type: DataTypes.DATE,
        allowNull: false,
        defaultValue: DataTypes.NOW,
      },
    },
    {
      tableName: 'activity_logs',
      timestamps: false,
    }
  );

  ActivityLog.associate = (models) => {
    ActivityLog.belongsTo(models.User, { foreignKey: 'actorUserId', as: 'actor' });
  };

  return ActivityLog;
};
