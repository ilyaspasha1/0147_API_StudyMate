module.exports = (sequelize, DataTypes) => {
  const StudySchedule = sequelize.define(
    'StudySchedule',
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
        allowNull: true,
        defaultValue: null,
      },
      title: {
        type: DataTypes.STRING(200),
        allowNull: false,
      },
      sessionDate: {
        type: DataTypes.DATEONLY,
        allowNull: false,
      },
      startTime: {
        type: DataTypes.TIME,
        allowNull: false,
      },
      duration: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: false,
        validate: {
          min: 1,
        },
      },
      status: {
        type: DataTypes.ENUM('Planned', 'Completed', 'Cancelled'),
        allowNull: false,
        defaultValue: 'Planned',
      },
    },
    {
      tableName: 'study_schedules',
      timestamps: true,
    }
  );

  StudySchedule.associate = (models) => {
    StudySchedule.belongsTo(models.User, { foreignKey: 'userId', as: 'owner' });
    StudySchedule.belongsTo(models.Course, { foreignKey: 'courseId', as: 'course' });
  };

  return StudySchedule;
};
