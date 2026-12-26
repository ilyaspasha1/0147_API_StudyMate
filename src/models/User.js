module.exports = (sequelize, DataTypes) => {
  const User = sequelize.define(
    'User',
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        autoIncrement: true,
        primaryKey: true,
      },
      name: {
        type: DataTypes.STRING(120),
        allowNull: false,
      },
      email: {
        type: DataTypes.STRING(191),
        allowNull: false,
        unique: true,
        validate: {
          isEmail: true,
        },
      },
      passwordHash: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      role: {
        type: DataTypes.ENUM('STUDENT', 'ADMIN'),
        allowNull: false,
        defaultValue: 'STUDENT',
      },
      accountStatus: {
        type: DataTypes.ENUM('ACTIVE', 'INACTIVE'),
        allowNull: false,
        defaultValue: 'ACTIVE',
      },
    },
    {
      tableName: 'users',
      timestamps: true,
      defaultScope: {
        attributes: { exclude: ['passwordHash'] },
      },
      scopes: {
        withPassword: {
          attributes: { include: ['passwordHash'] },
        },
      },
    }
  );

  User.prototype.toSafeJSON = function toSafeJSON() {
    const values = { ...this.get() };
    delete values.passwordHash;
    return values;
  };

  User.associate = (models) => {
    User.hasMany(models.RefreshToken, { foreignKey: 'userId', as: 'refreshTokens' });
    User.hasMany(models.Course, { foreignKey: 'userId', as: 'courses' });
    User.hasMany(models.Assignment, { foreignKey: 'userId', as: 'assignments' });
    User.hasMany(models.Note, { foreignKey: 'userId', as: 'notes' });
    User.hasMany(models.StudySchedule, { foreignKey: 'userId', as: 'schedules' });
    User.hasMany(models.Resource, { foreignKey: 'userId', as: 'resources' });
    User.hasMany(models.ActivityLog, { foreignKey: 'actorUserId', as: 'activityLogs' });
  };

  return User;
};
