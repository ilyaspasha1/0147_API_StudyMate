const { Op, fn, col } = require('sequelize');
const { sequelize, Course, Assignment, Note, StudySchedule, Resource } = require('../models');
const AppError = require('../utils/AppError');
const { parsePagination, getSearchTerm } = require('../utils/pagination');
const { ensureCourseOwnedBy } = require('../utils/ownership');

async function attachLinkedAssignmentCounts(courses) {
  if (!courses.length) return [];
  const courseIds = courses.map((course) => course.id);
  const rows = await Assignment.findAll({
    attributes: ['courseId', [fn('COUNT', col('id')), 'count']],
    where: { courseId: { [Op.in]: courseIds } },
    group: ['courseId'],
    raw: true,
  });

  const countMap = new Map();
  for (const row of rows) {
    countMap.set(Number(row.courseId), Number(row.count));
  }

  return courses.map((course) => ({
    ...course.toJSON(),
    linkedAssignmentsCount: countMap.get(Number(course.id)) || 0,
  }));
}

async function createCourse(userId, payload) {
  const course = await Course.create({
    userId,
    courseName: payload.courseName.trim(),
    courseCode: payload.courseCode.trim(),
    lecturer: payload.lecturer ? payload.lecturer.trim() : '',
    semester: payload.semester.trim(),
    description: payload.description !== undefined ? payload.description : null,
  });
  return { ...course.toJSON(), linkedAssignmentsCount: 0 };
}

async function listCourses(userId, query = {}) {
  const { page, limit, offset } = parsePagination(query);
  const searchTerm = getSearchTerm(query);
  const where = { userId };

  if (query.semester && query.semester.trim()) {
    where.semester = query.semester.trim();
  }

  if (searchTerm) {
    const pattern = `%${searchTerm}%`;
    where[Op.or] = [
      { courseName: { [Op.like]: pattern } },
      { courseCode: { [Op.like]: pattern } },
      { lecturer: { [Op.like]: pattern } },
    ];
  }

  const { rows, count } = await Course.findAndCountAll({
    where,
    order: [['updatedAt', 'DESC'], ['id', 'DESC']],
    limit,
    offset,
  });

  const data = await attachLinkedAssignmentCounts(rows);
  return { data, page, limit, total: count };
}

async function getCourseById(userId, courseId) {
  const course = await ensureCourseOwnedBy(courseId, userId);
  const linkedAssignmentsCount = await Assignment.count({ where: { courseId: course.id } });
  return { ...course.toJSON(), linkedAssignmentsCount };
}

async function updateCourse(userId, courseId, payload) {
  const course = await ensureCourseOwnedBy(courseId, userId);

  if (payload.courseName !== undefined) course.courseName = payload.courseName.trim();
  if (payload.courseCode !== undefined) course.courseCode = payload.courseCode.trim();
  if (payload.semester !== undefined) course.semester = payload.semester.trim();
  if (payload.lecturer !== undefined) {
    course.lecturer = payload.lecturer === null ? '' : payload.lecturer.trim();
  }
  if (payload.description !== undefined) {
    course.description = payload.description === '' ? null : payload.description;
  }

  await course.save();
  const linkedAssignmentsCount = await Assignment.count({ where: { courseId: course.id } });
  return { ...course.toJSON(), linkedAssignmentsCount };
}

async function deleteCourse(userId, courseId, { force = false } = {}) {
  return sequelize.transaction(async (transaction) => {
    const course = await ensureCourseOwnedBy(courseId, userId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    const linkedAssignmentsCount = await Assignment.count({
      where: { courseId: course.id },
      transaction,
    });

    if (linkedAssignmentsCount > 0 && !force) {
      throw new AppError(
        `Cannot delete course because ${linkedAssignmentsCount} linked assignment(s) exist. Pass force=true after user confirmation to delete linked assignments.`,
        409,
        null,
        { linkedAssignmentsCount }
      );
    }

    if (linkedAssignmentsCount > 0) {
      await Assignment.destroy({ where: { courseId: course.id }, transaction });
    }
    await Note.update({ courseId: null }, { where: { courseId: course.id }, transaction });
    await StudySchedule.update({ courseId: null }, { where: { courseId: course.id }, transaction });
    await Resource.update({ courseId: null }, { where: { courseId: course.id }, transaction });
    await course.destroy({ transaction });

    return {
      deletedCourseId: course.id,
      deletedAssignmentsCount: linkedAssignmentsCount,
    };
  });
}

module.exports = {
  createCourse,
  listCourses,
  getCourseById,
  updateCourse,
  deleteCourse,
  attachLinkedAssignmentCounts,
};
