const { Op } = require('sequelize');
const { Assignment, Course } = require('../models');
const { parsePagination, getSearchTerm } = require('../utils/pagination');
const { ensureRecordOwnedBy, ensureCourseOwnedBy } = require('../utils/ownership');

const COURSE_SUMMARY_INCLUDE = {
  model: Course,
  as: 'course',
  attributes: ['id', 'courseName', 'courseCode', 'semester'],
};

const SORT_WHITELIST = new Set(['dueDate', 'updatedAt', 'title', 'createdAt']);

async function createAssignment(userId, payload) {
  await ensureCourseOwnedBy(payload.courseId, userId);

  const assignment = await Assignment.create({
    userId,
    courseId: payload.courseId,
    title: payload.title.trim(),
    description: payload.description !== undefined ? payload.description : null,
    dueDate: new Date(payload.dueDate),
    status: payload.status || 'Planned',
    attachmentRef: payload.attachmentRef !== undefined ? payload.attachmentRef : null,
  });

  return Assignment.findByPk(assignment.id, { include: [COURSE_SUMMARY_INCLUDE] });
}

async function listAssignments(userId, query = {}) {
  const { page, limit, offset } = parsePagination(query);
  const searchTerm = getSearchTerm(query);
  const where = { userId };

  if (query.courseId) {
    where.courseId = Number(query.courseId);
  }
  if (query.status) {
    where.status = query.status;
  }
  if (query.dueFrom || query.dueTo) {
    where.dueDate = {};
    if (query.dueFrom) where.dueDate[Op.gte] = new Date(query.dueFrom);
    if (query.dueTo) where.dueDate[Op.lte] = new Date(query.dueTo);
  }
  if (searchTerm) {
    const pattern = `%${searchTerm}%`;
    where[Op.or] = [
      { title: { [Op.like]: pattern } },
      { description: { [Op.like]: pattern } },
    ];
  }

  const sortField = SORT_WHITELIST.has(query.sortBy) ? query.sortBy : 'dueDate';
  const sortOrder = String(query.order || 'ASC').toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

  const { rows, count } = await Assignment.findAndCountAll({
    where,
    include: [COURSE_SUMMARY_INCLUDE],
    order: [[sortField, sortOrder], ['id', 'DESC']],
    limit,
    offset,
  });

  return { data: rows, page, limit, total: count };
}

async function getAssignmentById(userId, assignmentId) {
  return ensureRecordOwnedBy(Assignment, assignmentId, userId, 'Assignment', {
    include: [COURSE_SUMMARY_INCLUDE],
  });
}

async function updateAssignment(userId, assignmentId, payload) {
  const assignment = await ensureRecordOwnedBy(Assignment, assignmentId, userId, 'Assignment');

  if (payload.courseId !== undefined && Number(payload.courseId) !== Number(assignment.courseId)) {
    await ensureCourseOwnedBy(payload.courseId, userId);
    assignment.courseId = payload.courseId;
  }

  if (payload.title !== undefined) assignment.title = payload.title.trim();
  if (payload.description !== undefined) {
    assignment.description = payload.description === '' ? null : payload.description;
  }
  if (payload.dueDate !== undefined) assignment.dueDate = new Date(payload.dueDate);
  if (payload.status !== undefined) assignment.status = payload.status;
  if (payload.attachmentRef !== undefined) {
    assignment.attachmentRef = payload.attachmentRef === '' ? null : payload.attachmentRef;
  }

  await assignment.save();
  return Assignment.findByPk(assignment.id, { include: [COURSE_SUMMARY_INCLUDE] });
}

async function deleteAssignment(userId, assignmentId) {
  const assignment = await ensureRecordOwnedBy(Assignment, assignmentId, userId, 'Assignment');
  await assignment.destroy();
  return { deletedAssignmentId: assignment.id };
}

module.exports = {
  createAssignment,
  listAssignments,
  getAssignmentById,
  updateAssignment,
  deleteAssignment,
};
