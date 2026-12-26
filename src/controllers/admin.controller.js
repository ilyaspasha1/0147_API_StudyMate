const asyncHandler = require('../utils/asyncHandler');
const { sendCreated, sendSuccess, sendPaginated } = require('../utils/apiResponse');
const adminService = require('../services/admin.service');
const activityLogService = require('../services/activityLog.service');

const dashboard = asyncHandler(async (req, res) => {
  const data = await adminService.getAdminDashboard();
  return sendSuccess(res, {
    message: 'Admin dashboard retrieved successfully',
    data,
  });
});

const listActivityLogs = asyncHandler(async (req, res) => {
  const result = await activityLogService.listActivityLogs(req.query);
  return sendPaginated(res, {
    message: 'Activity logs retrieved successfully',
    data: result.data,
    page: result.page,
    limit: result.limit,
    total: result.total,
  });
});

const listStudents = asyncHandler(async (req, res) => {
  const result = await adminService.listStudents(req.query);
  return sendPaginated(res, {
    message: 'Student accounts retrieved successfully',
    data: result.data,
    page: result.page,
    limit: result.limit,
    total: result.total,
  });
});

const getStudent = asyncHandler(async (req, res) => {
  const data = await adminService.getStudentById(req.params.id);
  return sendSuccess(res, {
    message: 'Student account retrieved successfully',
    data,
  });
});

const updateStudent = asyncHandler(async (req, res) => {
  const data = await adminService.updateStudent(req.user.id, req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Student account updated successfully',
    data,
  });
});

const updateStudentStatus = asyncHandler(async (req, res) => {
  const data = await adminService.updateStudentStatus(
    req.user.id,
    req.params.id,
    req.body.accountStatus
  );
  return sendSuccess(res, {
    message: `Student account ${req.body.accountStatus === 'ACTIVE' ? 'activated' : 'deactivated'} successfully`,
    data,
  });
});

const listCourses = asyncHandler(async (req, res) => {
  const result = await adminService.listCourses(req.query);
  return sendPaginated(res, {
    message: 'Courses retrieved successfully',
    data: result.data,
    page: result.page,
    limit: result.limit,
    total: result.total,
  });
});

const getCourse = asyncHandler(async (req, res) => {
  const data = await adminService.getCourseById(req.params.id);
  return sendSuccess(res, {
    message: 'Course retrieved successfully',
    data,
  });
});

const createCourse = asyncHandler(async (req, res) => {
  const data = await adminService.createCourse(req.user.id, req.body);
  return sendCreated(res, {
    message: 'Course created successfully',
    data,
  });
});

const updateCourse = asyncHandler(async (req, res) => {
  const data = await adminService.updateCourse(req.user.id, req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Course updated successfully',
    data,
  });
});

const deleteCourse = asyncHandler(async (req, res) => {
  const force = String(req.query.force).toLowerCase() === 'true';
  const data = await adminService.deleteCourse(req.user.id, req.params.id, { force });
  return sendSuccess(res, {
    message: 'Course deleted successfully',
    data,
  });
});

const listAssignments = asyncHandler(async (req, res) => {
  const result = await adminService.listAssignments(req.query);
  return sendPaginated(res, {
    message: 'Assignments retrieved successfully',
    data: result.data,
    page: result.page,
    limit: result.limit,
    total: result.total,
  });
});

const getAssignment = asyncHandler(async (req, res) => {
  const data = await adminService.getAssignmentById(req.params.id);
  return sendSuccess(res, {
    message: 'Assignment retrieved successfully',
    data,
  });
});

const createAssignment = asyncHandler(async (req, res) => {
  const data = await adminService.createAssignment(req.user.id, req.body);
  return sendCreated(res, {
    message: 'Assignment created successfully',
    data,
  });
});

const updateAssignment = asyncHandler(async (req, res) => {
  const data = await adminService.updateAssignment(req.user.id, req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Assignment updated successfully',
    data,
  });
});

const deleteAssignment = asyncHandler(async (req, res) => {
  const data = await adminService.deleteAssignment(req.user.id, req.params.id);
  return sendSuccess(res, {
    message: 'Assignment deleted successfully',
    data,
  });
});

module.exports = {
  dashboard,
  listActivityLogs,
  listStudents,
  getStudent,
  updateStudent,
  updateStudentStatus,
  listCourses,
  getCourse,
  createCourse,
  updateCourse,
  deleteCourse,
  listAssignments,
  getAssignment,
  createAssignment,
  updateAssignment,
  deleteAssignment,
};
