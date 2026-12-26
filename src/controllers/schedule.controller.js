const asyncHandler = require('../utils/asyncHandler');
const { sendCreated, sendSuccess, sendPaginated } = require('../utils/apiResponse');
const scheduleService = require('../services/schedule.service');

const create = asyncHandler(async (req, res) => {
  const data = await scheduleService.createSchedule(req.user.id, req.body);
  return sendCreated(res, {
    message: 'Study schedule created successfully',
    data,
  });
});

const list = asyncHandler(async (req, res) => {
  const result = await scheduleService.listSchedules(req.user.id, req.query);
  return sendPaginated(res, {
    message: 'Study schedules retrieved successfully',
    data: result.data,
    page: result.page,
    limit: result.limit,
    total: result.total,
  });
});

const getById = asyncHandler(async (req, res) => {
  const data = await scheduleService.getScheduleById(req.user.id, req.params.id);
  return sendSuccess(res, {
    message: 'Study schedule retrieved successfully',
    data,
  });
});

const update = asyncHandler(async (req, res) => {
  const data = await scheduleService.updateSchedule(req.user.id, req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Study schedule updated successfully',
    data,
  });
});

const remove = asyncHandler(async (req, res) => {
  const data = await scheduleService.deleteSchedule(req.user.id, req.params.id);
  return sendSuccess(res, {
    message: 'Study schedule deleted successfully',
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
