const { Op } = require('sequelize');
const { Course, Assignment, Note, StudySchedule, Resource } = require('../models');

async function getStudentDashboard(userId) {
  const todayDateOnly = new Date().toISOString().slice(0, 10);

  const [
    coursesCount,
    assignmentsCount,
    plannedCount,
    inProgressCount,
    completedCount,
    notesCount,
    schedulesCount,
    resourcesCount,
    upcomingAssignments,
    upcomingSchedules,
  ] = await Promise.all([
    Course.count({ where: { userId } }),
    Assignment.count({ where: { userId } }),
    Assignment.count({ where: { userId, status: 'Planned' } }),
    Assignment.count({ where: { userId, status: 'In Progress' } }),
    Assignment.count({ where: { userId, status: 'Completed' } }),
    Note.count({ where: { userId } }),
    StudySchedule.count({ where: { userId } }),
    Resource.count({ where: { userId } }),
    Assignment.findAll({
      where: {
        userId,
        status: { [Op.ne]: 'Completed' },
      },
      include: [
        {
          model: Course,
          as: 'course',
          attributes: ['id', 'courseName', 'courseCode'],
        },
      ],
      order: [['dueDate', 'ASC']],
      limit: 5,
    }),
    StudySchedule.findAll({
      where: {
        userId,
        status: 'Planned',
        sessionDate: { [Op.gte]: todayDateOnly },
      },
      include: [
        {
          model: Course,
          as: 'course',
          attributes: ['id', 'courseName', 'courseCode'],
          required: false,
        },
      ],
      order: [['sessionDate', 'ASC'], ['startTime', 'ASC']],
      limit: 5,
    }),
  ]);

  return {
    summary: {
      coursesCount,
      assignmentsCount,
      pendingAssignmentsCount: plannedCount + inProgressCount,
      plannedAssignmentsCount: plannedCount,
      inProgressAssignmentsCount: inProgressCount,
      completedAssignmentsCount: completedCount,
      notesCount,
      schedulesCount,
      resourcesCount,
    },
    upcomingAssignments,
    upcomingSchedules,
  };
}

module.exports = { getStudentDashboard };
