module.exports = (sequelize, DataTypes) => {
  const Course = sequelize.define(
    'Course',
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
      courseName: {
        type: DataTypes.STRING(150),
        allowNull: false,
      },
      courseCode: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      lecturer: {
        type: DataTypes.STRING(120),
        allowNull: true,
        defaultValue: '',
      },
      semester: {
        type: DataTypes.STRING(50),
        allowNull: false,
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: true,
        defaultValue: null,
      },
    },
    {
      tableName: 'courses',
      timestamps: true,
    }
  );

  Course.associate = (models) => {
    Course.belongsTo(models.User, { foreignKey: 'userId', as: 'owner' });
    Course.hasMany(models.Assignment, { foreignKey: 'courseId', as: 'assignments' });
    Course.hasMany(models.Note, { foreignKey: 'courseId', as: 'notes' });
    Course.hasMany(models.StudySchedule, { foreignKey: 'courseId', as: 'schedules' });
    Course.hasMany(models.Resource, { foreignKey: 'courseId', as: 'resources' });
  };

  return Course;
};
