const asyncHandler = require('../utils/asyncHandler');
const { sendCreated, sendSuccess, sendPaginated } = require('../utils/apiResponse');
const resourceService = require('../services/resource.service');

const create = asyncHandler(async (req, res) => {
  const data = await resourceService.createResource(req.user.id, req.body);
  return sendCreated(res, {
    message: 'Academic resource created successfully',
    data,
  });
});

const list = asyncHandler(async (req, res) => {
  const result = await resourceService.listResources(req.user.id, req.query);
  return sendPaginated(res, {
    message: 'Academic resources retrieved successfully',
    data: result.data,
    page: result.page,
    limit: result.limit,
    total: result.total,
  });
});

const getById = asyncHandler(async (req, res) => {
  const data = await resourceService.getResourceById(req.user.id, req.params.id);
  return sendSuccess(res, {
    message: 'Academic resource retrieved successfully',
    data,
  });
});

const update = asyncHandler(async (req, res) => {
  const data = await resourceService.updateResource(req.user.id, req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Academic resource updated successfully',
    data,
  });
});

const remove = asyncHandler(async (req, res) => {
  const data = await resourceService.deleteResource(req.user.id, req.params.id);
  return sendSuccess(res, {
    message: 'Academic resource deleted successfully',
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
