const asyncHandler = require('../utils/asyncHandler');
const { sendSuccess } = require('../utils/apiResponse');
const dashboardService = require('../services/dashboard.service');

const getDashboard = asyncHandler(async (req, res) => {
  const data = await dashboardService.getStudentDashboard(req.user.id);
  return sendSuccess(res, {
    message: 'Student dashboard retrieved successfully',
    data,
  });
});

module.exports = { getDashboard };
