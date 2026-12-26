const asyncHandler = require('../utils/asyncHandler');
const { sendCreated, sendSuccess, sendPaginated } = require('../utils/apiResponse');
const assignmentService = require('../services/assignment.service');

const create = asyncHandler(async (req, res) => {
  const data = await assignmentService.createAssignment(req.user.id, req.body);
  return sendCreated(res, {
    message: 'Assignment created successfully',
    data,
  });
});

const list = asyncHandler(async (req, res) => {
  const result = await assignmentService.listAssignments(req.user.id, req.query);
  return sendPaginated(res, {
    message: 'Assignments retrieved successfully',
    data: result.data,
    page: result.page,
    limit: result.limit,
    total: result.total,
  });
});

const getById = asyncHandler(async (req, res) => {
  const data = await assignmentService.getAssignmentById(req.user.id, req.params.id);
  return sendSuccess(res, {
    message: 'Assignment retrieved successfully',
    data,
  });
});

const update = asyncHandler(async (req, res) => {
  const data = await assignmentService.updateAssignment(req.user.id, req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Assignment updated successfully',
    data,
  });
});

const remove = asyncHandler(async (req, res) => {
  const data = await assignmentService.deleteAssignment(req.user.id, req.params.id);
  return sendSuccess(res, {
    message: 'Assignment deleted successfully',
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
