module.exports = (sequelize, DataTypes) => {
  const Note = sequelize.define(
    'Note',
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
      content: {
        type: DataTypes.TEXT('long'),
        allowNull: false,
      },
    },
    {
      tableName: 'notes',
      timestamps: true,
    }
  );

  Note.associate = (models) => {
    Note.belongsTo(models.User, { foreignKey: 'userId', as: 'owner' });
    Note.belongsTo(models.Course, { foreignKey: 'courseId', as: 'course' });
  };

  return Note;
};
