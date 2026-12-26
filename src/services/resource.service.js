const { Op } = require('sequelize');
const { Resource, Course } = require('../models');
const { parsePagination, getSearchTerm } = require('../utils/pagination');
const { ensureRecordOwnedBy, ensureCourseOwnedBy } = require('../utils/ownership');

const COURSE_SUMMARY_INCLUDE = {
  model: Course,
  as: 'course',
  attributes: ['id', 'courseName', 'courseCode', 'semester'],
  required: false,
};

async function createResource(userId, payload) {
  let courseId = null;
  if (payload.courseId !== undefined && payload.courseId !== null) {
    await ensureCourseOwnedBy(payload.courseId, userId);
    courseId = payload.courseId;
  }

  const resource = await Resource.create({
    userId,
    courseId,
    title: payload.title.trim(),
    description: payload.description !== undefined ? payload.description : null,
    fileName: payload.fileName.trim(),
    fileType: payload.fileType.trim(),
    localUri: payload.localUri.trim(),
  });

  return Resource.findByPk(resource.id, { include: [COURSE_SUMMARY_INCLUDE] });
}

async function listResources(userId, query = {}) {
  const { page, limit, offset } = parsePagination(query);
  const searchTerm = getSearchTerm(query);
  const where = { userId };

  if (query.courseId) {
    where.courseId = Number(query.courseId);
  }
  if (query.fileType && query.fileType.trim()) {
    where.fileType = { [Op.like]: `%${query.fileType.trim()}%` };
  }
  if (searchTerm) {
    const pattern = `%${searchTerm}%`;
    where[Op.or] = [
      { title: { [Op.like]: pattern } },
      { fileName: { [Op.like]: pattern } },
      { fileType: { [Op.like]: pattern } },
    ];
  }

  const { rows, count } = await Resource.findAndCountAll({
    where,
    include: [COURSE_SUMMARY_INCLUDE],
    order: [['updatedAt', 'DESC'], ['id', 'DESC']],
    limit,
    offset,
  });

  return { data: rows, page, limit, total: count };
}

async function getResourceById(userId, resourceId) {
  return ensureRecordOwnedBy(Resource, resourceId, userId, 'Resource', {
    include: [COURSE_SUMMARY_INCLUDE],
  });
}

async function updateResource(userId, resourceId, payload) {
  const resource = await ensureRecordOwnedBy(Resource, resourceId, userId, 'Resource');

  if (payload.courseId !== undefined) {
    if (payload.courseId === null) {
      resource.courseId = null;
    } else {
      await ensureCourseOwnedBy(payload.courseId, userId);
      resource.courseId = payload.courseId;
    }
  }

  if (payload.title !== undefined) resource.title = payload.title.trim();
  if (payload.description !== undefined) {
    resource.description = payload.description === '' ? null : payload.description;
  }
  if (payload.fileName !== undefined) resource.fileName = payload.fileName.trim();
  if (payload.fileType !== undefined) resource.fileType = payload.fileType.trim();
  if (payload.localUri !== undefined) resource.localUri = payload.localUri.trim();

  await resource.save();
  return Resource.findByPk(resource.id, { include: [COURSE_SUMMARY_INCLUDE] });
}

async function deleteResource(userId, resourceId) {
  const resource = await ensureRecordOwnedBy(Resource, resourceId, userId, 'Resource');
  await resource.destroy();
  return { deletedResourceId: resource.id };
}

module.exports = {
  createResource,
  listResources,
  getResourceById,
  updateResource,
  deleteResource,
};
