const { Op, fn, col } = require('sequelize');
const {
  sequelize,
  User,
  Course,
  Assignment,
  Note,
  StudySchedule,
  Resource,
} = require('../models');
const AppError = require('../utils/AppError');
const { parsePagination, getSearchTerm } = require('../utils/pagination');
const { revokeAllUserRefreshTokens } = require('./auth.service');
const { recordActivity, getRecentActivities } = require('./activityLog.service');
const { attachLinkedAssignmentCounts } = require('./course.service');
const { normalizeEmail } = require('../utils/email');

const OWNER_INCLUDE = {
  model: User,
  as: 'owner',
  attributes: ['id', 'name', 'email', 'accountStatus'],
};

const COURSE_SUMMARY_INCLUDE = {
  model: Course,
  as: 'course',
  attributes: ['id', 'courseName', 'courseCode', 'semester', 'userId'],
};

const SORT_WHITELIST = new Set(['dueDate', 'updatedAt', 'title', 'createdAt']);

async function getAdminDashboard() {
  const [
    totalStudents,
    activeStudents,
    inactiveStudents,
    totalCourses,
    totalAssignments,
    plannedAssignments,
    inProgressAssignments,
    completedAssignments,
    recentActivities,
  ] = await Promise.all([
    User.count({ where: { role: 'STUDENT' } }),
    User.count({ where: { role: 'STUDENT', accountStatus: 'ACTIVE' } }),
    User.count({ where: { role: 'STUDENT', accountStatus: 'INACTIVE' } }),
    Course.count(),
    Assignment.count(),
    Assignment.count({ where: { status: 'Planned' } }),
    Assignment.count({ where: { status: 'In Progress' } }),
    Assignment.count({ where: { status: 'Completed' } }),
    getRecentActivities(10),
  ]);

  return {
    summary: {
      totalStudents,
      activeStudents,
      inactiveStudents,
      totalCourses,
      totalAssignments,
      assignmentsByStatus: {
        Planned: plannedAssignments,
        'In Progress': inProgressAssignments,
        Completed: completedAssignments,
      },
    },
    recentActivities,
  };
}

async function ensureStudentExists(studentId, transaction = undefined) {
  const user = await User.findByPk(studentId, { transaction });
  if (!user) {
    throw new AppError('Student account not found', 404);
  }
  if (user.role !== 'STUDENT') {
    throw new AppError('Target account is not a Student account', 400);
  }
  return user;
}

async function listStudents(query = {}) {
  const { page, limit, offset } = parsePagination(query);
  const searchTerm = getSearchTerm(query);
  const where = { role: 'STUDENT' };

  if (query.status) {
    where.accountStatus = query.status;
  }
  if (searchTerm) {
    const pattern = `%${searchTerm}%`;
    where[Op.or] = [
      { name: { [Op.like]: pattern } },
      { email: { [Op.like]: pattern } },
    ];
  }

  const { rows, count } = await User.findAndCountAll({
    where,
    attributes: ['id', 'name', 'email', 'role', 'accountStatus', 'createdAt', 'updatedAt'],
    order: [['createdAt', 'DESC'], ['id', 'DESC']],
    limit,
    offset,
  });

  if (rows.length === 0) {
    return { data: [], page, limit, total: count };
  }

  const studentIds = rows.map((student) => student.id);
  const [courseCounts, assignmentCounts] = await Promise.all([
    Course.findAll({
      attributes: ['userId', [fn('COUNT', col('id')), 'count']],
      where: { userId: { [Op.in]: studentIds } },
      group: ['userId'],
      raw: true,
    }),
    Assignment.findAll({
      attributes: ['userId', [fn('COUNT', col('id')), 'count']],
      where: { userId: { [Op.in]: studentIds } },
      group: ['userId'],
      raw: true,
    }),
  ]);

  const courseMap = new Map(courseCounts.map((row) => [Number(row.userId), Number(row.count)]));
  const assignmentMap = new Map(assignmentCounts.map((row) => [Number(row.userId), Number(row.count)]));

  const data = rows.map((student) => ({
    ...student.toSafeJSON(),
    coursesCount: courseMap.get(Number(student.id)) || 0,
    assignmentsCount: assignmentMap.get(Number(student.id)) || 0,
  }));

  return { data, page, limit, total: count };
}

async function getStudentById(studentId) {
  const student = await ensureStudentExists(studentId);
  const [coursesCount, assignmentsCount] = await Promise.all([
    Course.count({ where: { userId: student.id } }),
    Assignment.count({ where: { userId: student.id } }),
  ]);

  return {
    ...student.toSafeJSON(),
    coursesCount,
    assignmentsCount,
  };
}

async function updateStudent(actorUserId, studentId, payload) {
  return sequelize.transaction(async (transaction) => {
    const student = await ensureStudentExists(studentId, transaction);
    const changes = [];

    if (payload.email !== undefined) {
      const normalizedEmail = normalizeEmail(payload.email);
      if (normalizedEmail !== student.email) {
        const duplicate = await User.findOne({
          where: { email: normalizedEmail, id: { [Op.ne]: student.id } },
          transaction,
        });
        if (duplicate) {
          throw new AppError('Email address is already registered', 409);
        }
        student.email = normalizedEmail;
        changes.push('email');
      }
    }

    if (payload.name !== undefined && payload.name.trim() !== student.name) {
      student.name = payload.name.trim();
      changes.push('name');
    }

    let statusChangedToInactive = false;
    if (payload.accountStatus !== undefined && payload.accountStatus !== student.accountStatus) {
      student.accountStatus = payload.accountStatus;
      changes.push(`accountStatus=${payload.accountStatus}`);
      if (payload.accountStatus === 'INACTIVE') {
        statusChangedToInactive = true;
      }
    }

    await student.save({ transaction });

    if (statusChangedToInactive) {
      await revokeAllUserRefreshTokens(student.id, transaction);
    }

    await recordActivity({
      actorUserId,
      actionType: 'UPDATE_STUDENT',
      targetType: 'USER',
      targetId: student.id,
      description: `Updated student account "${student.email}" (${changes.length ? changes.join(', ') : 'no changes'})`,
      transaction,
    });

    return student.toSafeJSON();
  });
}

async function updateStudentStatus(actorUserId, studentId, accountStatus) {
  return sequelize.transaction(async (transaction) => {
    const student = await ensureStudentExists(studentId, transaction);
    student.accountStatus = accountStatus;
    await student.save({ transaction });

    if (accountStatus === 'INACTIVE') {
      await revokeAllUserRefreshTokens(student.id, transaction);
    }

    const actionType = accountStatus === 'ACTIVE' ? 'ACTIVATE_STUDENT' : 'DEACTIVATE_STUDENT';
    await recordActivity({
      actorUserId,
      actionType,
      targetType: 'USER',
      targetId: student.id,
      description: `${accountStatus === 'ACTIVE' ? 'Activated' : 'Deactivated'} student account "${student.email}"`,
      transaction,
    });

    return student.toSafeJSON();
  });
}

async function listCourses(query = {}) {
  const { page, limit, offset } = parsePagination(query);
  const searchTerm = getSearchTerm(query);
  const where = {};

  if (query.userId) {
    where.userId = Number(query.userId);
  }
  if (query.semester && query.semester.trim()) {
    where.semester = query.semester.trim();
  }
  if (searchTerm) {
    const pattern = `%${searchTerm}%`;
    where[Op.or] = [
      { courseName: { [Op.like]: pattern } },
      { courseCode: { [Op.like]: pattern } },
      { lecturer: { [Op.like]: pattern } },
      { '$owner.name$': { [Op.like]: pattern } },
      { '$owner.email$': { [Op.like]: pattern } },
    ];
  }

  const { rows, count } = await Course.findAndCountAll({
    where,
    include: [OWNER_INCLUDE],
    order: [['updatedAt', 'DESC'], ['id', 'DESC']],
    limit,
    offset,
    subQuery: false,
    distinct: true,
  });

  const data = await attachLinkedAssignmentCounts(rows);
  return { data, page, limit, total: count };
}

async function getCourseById(courseId) {
  const course = await Course.findByPk(courseId, { include: [OWNER_INCLUDE] });
  if (!course) {
    throw new AppError('Course not found', 404);
  }
  const linkedAssignmentsCount = await Assignment.count({ where: { courseId: course.id } });
  return { ...course.toJSON(), linkedAssignmentsCount };
}

async function createCourse(actorUserId, payload) {
  return sequelize.transaction(async (transaction) => {
    const student = await ensureStudentExists(payload.userId, transaction);

    const course = await Course.create(
      {
        userId: student.id,
        courseName: payload.courseName.trim(),
        courseCode: payload.courseCode.trim(),
        lecturer: payload.lecturer ? payload.lecturer.trim() : '',
        semester: payload.semester.trim(),
        description: payload.description !== undefined ? payload.description : null,
      },
      { transaction }
    );

    await recordActivity({
      actorUserId,
      actionType: 'CREATE_COURSE',
      targetType: 'COURSE',
      targetId: course.id,
      description: `Created course "${course.courseCode} - ${course.courseName}" for student "${student.email}"`,
      transaction,
    });

    const created = await Course.findByPk(course.id, { include: [OWNER_INCLUDE], transaction });
    return { ...created.toJSON(), linkedAssignmentsCount: 0 };
  });
}

async function updateCourse(actorUserId, courseId, payload) {
  return sequelize.transaction(async (transaction) => {
    const course = await Course.findByPk(courseId, { transaction });
    if (!course) {
      throw new AppError('Course not found', 404);
    }

    if (payload.userId !== undefined && Number(payload.userId) !== Number(course.userId)) {
      const targetStudent = await ensureStudentExists(payload.userId, transaction);
      const linkedAssignmentsCount = await Assignment.count({
        where: { courseId: course.id },
        transaction,
      });
      if (linkedAssignmentsCount > 0) {
        await Assignment.update(
          { userId: targetStudent.id },
          { where: { courseId: course.id }, transaction }
        );
      }
      await Promise.all([
        Note.update(
          { courseId: null },
          { where: { courseId: course.id, userId: { [Op.ne]: targetStudent.id } }, transaction }
        ),
        StudySchedule.update(
          { courseId: null },
          { where: { courseId: course.id, userId: { [Op.ne]: targetStudent.id } }, transaction }
        ),
        Resource.update(
          { courseId: null },
          { where: { courseId: course.id, userId: { [Op.ne]: targetStudent.id } }, transaction }
        ),
      ]);
      course.userId = targetStudent.id;
    }

    if (payload.courseName !== undefined) course.courseName = payload.courseName.trim();
    if (payload.courseCode !== undefined) course.courseCode = payload.courseCode.trim();
    if (payload.semester !== undefined) course.semester = payload.semester.trim();
    if (payload.lecturer !== undefined) {
      course.lecturer = payload.lecturer === null ? '' : payload.lecturer.trim();
    }
    if (payload.description !== undefined) {
      course.description = payload.description === '' ? null : payload.description;
    }

    await course.save({ transaction });

    await recordActivity({
      actorUserId,
      actionType: 'UPDATE_COURSE',
      targetType: 'COURSE',
      targetId: course.id,
      description: `Updated course "${course.courseCode} - ${course.courseName}"`,
      transaction,
    });

    const updated = await Course.findByPk(course.id, { include: [OWNER_INCLUDE], transaction });
    const linkedAssignmentsCount = await Assignment.count({
      where: { courseId: course.id },
      transaction,
    });
    return { ...updated.toJSON(), linkedAssignmentsCount };
  });
}

async function deleteCourse(actorUserId, courseId, { force = false } = {}) {
  return sequelize.transaction(async (transaction) => {
    const course = await Course.findByPk(courseId, {
      transaction,
      lock: transaction.LOCK.UPDATE,
    });
    if (!course) {
      throw new AppError('Course not found', 404);
    }

    const linkedAssignmentsCount = await Assignment.count({
      where: { courseId: course.id },
      transaction,
    });

    if (linkedAssignmentsCount > 0 && !force) {
      throw new AppError(
        `Cannot delete course because ${linkedAssignmentsCount} linked assignment(s) exist. Pass force=true after confirmation to delete linked assignments.`,
        409,
        null,
        { linkedAssignmentsCount }
      );
    }

    const label = `${course.courseCode} - ${course.courseName}`;

    if (linkedAssignmentsCount > 0) {
      await Assignment.destroy({ where: { courseId: course.id }, transaction });
    }
    await Note.update({ courseId: null }, { where: { courseId: course.id }, transaction });
    await StudySchedule.update({ courseId: null }, { where: { courseId: course.id }, transaction });
    await Resource.update({ courseId: null }, { where: { courseId: course.id }, transaction });
    await course.destroy({ transaction });

    await recordActivity({
      actorUserId,
      actionType: 'DELETE_COURSE',
      targetType: 'COURSE',
      targetId: courseId,
      description: `Deleted course "${label}"${linkedAssignmentsCount > 0 ? ` and ${linkedAssignmentsCount} linked assignment(s)` : ''}`,
      transaction,
    });

    return {
      deletedCourseId: courseId,
      deletedAssignmentsCount: linkedAssignmentsCount,
    };
  });
}

async function listAssignments(query = {}) {
  const { page, limit, offset } = parsePagination(query);
  const searchTerm = getSearchTerm(query);
  const where = {};

  if (query.userId) {
    where.userId = Number(query.userId);
  }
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
      { '$owner.name$': { [Op.like]: pattern } },
      { '$owner.email$': { [Op.like]: pattern } },
    ];
  }

  const sortField = SORT_WHITELIST.has(query.sortBy) ? query.sortBy : 'dueDate';
  const sortOrder = String(query.order || 'ASC').toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

  const { rows, count } = await Assignment.findAndCountAll({
    where,
    include: [OWNER_INCLUDE, COURSE_SUMMARY_INCLUDE],
    order: [[sortField, sortOrder], ['id', 'DESC']],
    limit,
    offset,
    subQuery: false,
    distinct: true,
  });

  return { data: rows, page, limit, total: count };
}

async function getAssignmentById(assignmentId) {
  const assignment = await Assignment.findByPk(assignmentId, {
    include: [OWNER_INCLUDE, COURSE_SUMMARY_INCLUDE],
  });
  if (!assignment) {
    throw new AppError('Assignment not found', 404);
  }
  return assignment;
}

async function createAssignment(actorUserId, payload) {
  return sequelize.transaction(async (transaction) => {
    const course = await Course.findByPk(payload.courseId, { transaction });
    if (!course) {
      throw new AppError('Course not found', 404);
    }

    if (payload.userId !== undefined && Number(payload.userId) !== Number(course.userId)) {
      throw new AppError('Selected course does not belong to the specified student', 400);
    }

    const assignment = await Assignment.create(
      {
        userId: course.userId,
        courseId: course.id,
        title: payload.title.trim(),
        description: payload.description !== undefined ? payload.description : null,
        dueDate: new Date(payload.dueDate),
        status: payload.status || 'Planned',
        attachmentRef: payload.attachmentRef !== undefined ? payload.attachmentRef : null,
      },
      { transaction }
    );

    await recordActivity({
      actorUserId,
      actionType: 'CREATE_ASSIGNMENT',
      targetType: 'ASSIGNMENT',
      targetId: assignment.id,
      description: `Created assignment "${assignment.title}" under course "${course.courseCode}"`,
      transaction,
    });

    return Assignment.findByPk(assignment.id, {
      include: [OWNER_INCLUDE, COURSE_SUMMARY_INCLUDE],
      transaction,
    });
  });
}

async function updateAssignment(actorUserId, assignmentId, payload) {
  return sequelize.transaction(async (transaction) => {
    const assignment = await Assignment.findByPk(assignmentId, { transaction });
    if (!assignment) {
      throw new AppError('Assignment not found', 404);
    }

    let targetCourse = await Course.findByPk(assignment.courseId, { transaction });
    if (payload.courseId !== undefined && Number(payload.courseId) !== Number(assignment.courseId)) {
      targetCourse = await Course.findByPk(payload.courseId, { transaction });
      if (!targetCourse) {
        throw new AppError('Course not found', 404);
      }
      if (payload.userId !== undefined && Number(payload.userId) !== Number(targetCourse.userId)) {
        throw new AppError('Selected course does not belong to the specified student', 400);
      }
      assignment.courseId = targetCourse.id;
      assignment.userId = targetCourse.userId;
    } else if (
      payload.userId !== undefined &&
      Number(payload.userId) !== Number(targetCourse.userId)
    ) {
      throw new AppError('Cannot assign record to a different owner than its linked course', 400);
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

    await assignment.save({ transaction });

    await recordActivity({
      actorUserId,
      actionType: 'UPDATE_ASSIGNMENT',
      targetType: 'ASSIGNMENT',
      targetId: assignment.id,
      description: `Updated assignment "${assignment.title}" (status: ${assignment.status})`,
      transaction,
    });

    return Assignment.findByPk(assignment.id, {
      include: [OWNER_INCLUDE, COURSE_SUMMARY_INCLUDE],
      transaction,
    });
  });
}

async function deleteAssignment(actorUserId, assignmentId) {
  return sequelize.transaction(async (transaction) => {
    const assignment = await Assignment.findByPk(assignmentId, { transaction });
    if (!assignment) {
      throw new AppError('Assignment not found', 404);
    }

    const title = assignment.title;
    await assignment.destroy({ transaction });

    await recordActivity({
      actorUserId,
      actionType: 'DELETE_ASSIGNMENT',
      targetType: 'ASSIGNMENT',
      targetId: assignmentId,
      description: `Deleted assignment "${title}"`,
      transaction,
    });

    return { deletedAssignmentId: assignmentId };
  });
}

module.exports = {
  getAdminDashboard,
  listStudents,
  getStudentById,
  updateStudent,
  updateStudentStatus,
  listCourses,
  getCourseById,
  createCourse,
  updateCourse,
  deleteCourse,
  listAssignments,
  getAssignmentById,
  createAssignment,
  updateAssignment,
  deleteAssignment,
};
