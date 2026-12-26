const { Op } = require('sequelize');
const { StudySchedule, Course } = require('../models');
const { parsePagination, getSearchTerm } = require('../utils/pagination');
const { ensureRecordOwnedBy, ensureCourseOwnedBy } = require('../utils/ownership');

const COURSE_SUMMARY_INCLUDE = {
  model: Course,
  as: 'course',
  attributes: ['id', 'courseName', 'courseCode', 'semester'],
  required: false,
};

function normalizeTime(value) {
  return value.length === 5 ? `${value}:00` : value;
}

async function createSchedule(userId, payload) {
  let courseId = null;
  if (payload.courseId !== undefined && payload.courseId !== null) {
    await ensureCourseOwnedBy(payload.courseId, userId);
    courseId = payload.courseId;
  }

  const schedule = await StudySchedule.create({
    userId,
    courseId,
    title: payload.title.trim(),
    sessionDate: payload.sessionDate,
    startTime: normalizeTime(payload.startTime),
    duration: payload.duration,
    status: payload.status || 'Planned',
  });

  return StudySchedule.findByPk(schedule.id, { include: [COURSE_SUMMARY_INCLUDE] });
}

async function listSchedules(userId, query = {}) {
  const { page, limit, offset } = parsePagination(query);
  const searchTerm = getSearchTerm(query);
  const where = { userId };

  if (query.courseId) {
    where.courseId = Number(query.courseId);
  }
  if (query.status) {
    where.status = query.status;
  }
  if (query.date) {
    where.sessionDate = query.date;
  } else if (query.dateFrom || query.dateTo) {
    where.sessionDate = {};
    if (query.dateFrom) where.sessionDate[Op.gte] = query.dateFrom;
    if (query.dateTo) where.sessionDate[Op.lte] = query.dateTo;
  }

  if (searchTerm) {
    const pattern = `%${searchTerm}%`;
    where[Op.or] = [
      { title: { [Op.like]: pattern } },
      { '$course.courseName$': { [Op.like]: pattern } },
      { '$course.courseCode$': { [Op.like]: pattern } },
    ];
  }

  const { rows, count } = await StudySchedule.findAndCountAll({
    where,
    include: [COURSE_SUMMARY_INCLUDE],
    order: [['sessionDate', 'ASC'], ['startTime', 'ASC'], ['id', 'ASC']],
    limit,
    offset,
    subQuery: false,
    distinct: true,
  });

  return { data: rows, page, limit, total: count };
}

async function getScheduleById(userId, scheduleId) {
  return ensureRecordOwnedBy(StudySchedule, scheduleId, userId, 'Study schedule', {
    include: [COURSE_SUMMARY_INCLUDE],
  });
}

async function updateSchedule(userId, scheduleId, payload) {
  const schedule = await ensureRecordOwnedBy(StudySchedule, scheduleId, userId, 'Study schedule');

  if (payload.courseId !== undefined) {
    if (payload.courseId === null) {
      schedule.courseId = null;
    } else {
      await ensureCourseOwnedBy(payload.courseId, userId);
      schedule.courseId = payload.courseId;
    }
  }

  if (payload.title !== undefined) schedule.title = payload.title.trim();
  if (payload.sessionDate !== undefined) schedule.sessionDate = payload.sessionDate;
  if (payload.startTime !== undefined) schedule.startTime = normalizeTime(payload.startTime);
  if (payload.duration !== undefined) schedule.duration = payload.duration;
  if (payload.status !== undefined) schedule.status = payload.status;

  await schedule.save();
  return StudySchedule.findByPk(schedule.id, { include: [COURSE_SUMMARY_INCLUDE] });
}

async function deleteSchedule(userId, scheduleId) {
  const schedule = await ensureRecordOwnedBy(StudySchedule, scheduleId, userId, 'Study schedule');
  await schedule.destroy();
  return { deletedScheduleId: schedule.id };
}

module.exports = {
  createSchedule,
  listSchedules,
  getScheduleById,
  updateSchedule,
  deleteSchedule,
};
