const asyncHandler = require('../utils/asyncHandler');
const { sendCreated, sendSuccess, sendPaginated } = require('../utils/apiResponse');
const courseService = require('../services/course.service');

const create = asyncHandler(async (req, res) => {
  const data = await courseService.createCourse(req.user.id, req.body);
  return sendCreated(res, {
    message: 'Course created successfully',
    data,
  });
});

const list = asyncHandler(async (req, res) => {
  const result = await courseService.listCourses(req.user.id, req.query);
  return sendPaginated(res, {
    message: 'Courses retrieved successfully',
    data: result.data,
    page: result.page,
    limit: result.limit,
    total: result.total,
  });
});

const getById = asyncHandler(async (req, res) => {
  const data = await courseService.getCourseById(req.user.id, req.params.id);
  return sendSuccess(res, {
    message: 'Course retrieved successfully',
    data,
  });
});

const update = asyncHandler(async (req, res) => {
  const data = await courseService.updateCourse(req.user.id, req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Course updated successfully',
    data,
  });
});

const remove = asyncHandler(async (req, res) => {
  const force = String(req.query.force).toLowerCase() === 'true';
  const data = await courseService.deleteCourse(req.user.id, req.params.id, { force });
  return sendSuccess(res, {
    message: 'Course deleted successfully',
    data,
  });
});

module.exports = {
  create,
  list,
  getById,
  update,
  remove,
};
