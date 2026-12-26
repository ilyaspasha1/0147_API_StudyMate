const { Course } = require('../models');
const AppError = require('./AppError');

async function ensureRecordOwnedBy(Model, id, userId, entityName = 'Record', options = {}) {
  const record = await Model.findByPk(id, options);
  if (!record) {
    throw new AppError(`${entityName} not found`, 404);
  }
  if (Number(record.userId) !== Number(userId)) {
    throw new AppError(`You do not have permission to access this ${entityName.toLowerCase()}`, 403);
  }
  return record;
}

async function ensureCourseOwnedBy(courseId, userId, options = {}) {
  return ensureRecordOwnedBy(Course, courseId, userId, 'Course', options);
}

module.exports = {
  ensureRecordOwnedBy,
  ensureCourseOwnedBy,
};
