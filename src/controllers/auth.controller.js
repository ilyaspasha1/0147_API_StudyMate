const asyncHandler = require('../utils/asyncHandler');
const { sendCreated, sendSuccess } = require('../utils/apiResponse');
const authService = require('../services/auth.service');

const register = asyncHandler(async (req, res) => {
  const data = await authService.registerStudent({
    name: req.body.name,
    email: req.body.email,
    password: req.body.password,
    role: req.body.role,
  });
  return sendCreated(res, {
    message: 'Student account registered successfully',
    data,
  });
});

const login = asyncHandler(async (req, res) => {
  const data = await authService.loginUser({
    email: req.body.email,
    password: req.body.password,
  });
  return sendSuccess(res, {
    message: 'Login successful',
    data,
  });
});

const refresh = asyncHandler(async (req, res) => {
  const data = await authService.refreshSession({
    refreshToken: req.body.refreshToken,
  });
  return sendSuccess(res, {
    message: 'Tokens refreshed successfully',
    data,
  });
});

const logout = asyncHandler(async (req, res) => {
  const data = await authService.logoutSession({
    refreshToken: req.body.refreshToken,
    allDevices: req.body.allDevices,
    user: req.user || null,
  });
  return sendSuccess(res, {
    message: 'Logged out successfully',
    data,
  });
});

const getProfile = asyncHandler(async (req, res) => {
  const data = await authService.getProfile(req.user.id);
  return sendSuccess(res, {
    message: 'Profile retrieved successfully',
    data,
  });
});

const updateProfile = asyncHandler(async (req, res) => {
  const data = await authService.updateProfile(req.user.id, {
    name: req.body.name,
    currentPassword: req.body.currentPassword,
    newPassword: req.body.newPassword,
  });
  return sendSuccess(res, {
    message: 'Profile updated successfully',
    data,
  });
});

module.exports = {
  register,
  login,
  refresh,
  logout,
  getProfile,
  updateProfile,
};
