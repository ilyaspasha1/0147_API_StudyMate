const { body } = require('express-validator');

const passwordRule = (field) =>
  body(field)
    .isString()
    .withMessage(`${field} must be a string`)
    .isLength({ min: 8, max: 128 })
    .withMessage(`${field} must be between 8 and 128 characters`)
    .matches(/[A-Za-z]/)
    .withMessage(`${field} must contain at least one letter`)
    .matches(/\d/)
    .withMessage(`${field} must contain at least one number`);

const registerValidator = [
  body('name')
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 120 })
    .withMessage('Name must be between 2 and 120 characters'),
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Must be a valid email address')
    .isLength({ max: 191 })
    .withMessage('Email must not exceed 191 characters')
    .normalizeEmail(),
  passwordRule('password'),
];

const loginValidator = [
  body('email')
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Must be a valid email address')
    .normalizeEmail(),
  body('password')
    .notEmpty()
    .withMessage('Password is required')
    .isString()
    .withMessage('Password must be a string'),
];

const refreshValidator = [
  body('refreshToken')
    .notEmpty()
    .withMessage('Refresh token is required')
    .isString()
    .withMessage('Refresh token must be a string'),
];

const logoutValidator = [
  body('refreshToken')
    .optional()
    .isString()
    .withMessage('Refresh token must be a string'),
  body('allDevices')
    .optional()
    .isBoolean()
    .withMessage('allDevices must be a boolean'),
];

const updateProfileValidator = [
  body('name')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Name cannot be empty')
    .isLength({ min: 2, max: 120 })
    .withMessage('Name must be between 2 and 120 characters'),
  body('currentPassword')
    .optional()
    .isString()
    .withMessage('Current password must be a string'),
  body('newPassword')
    .optional()
    .isString()
    .withMessage('New password must be a string')
    .isLength({ min: 8, max: 128 })
    .withMessage('New password must be between 8 and 128 characters')
    .matches(/[A-Za-z]/)
    .withMessage('New password must contain at least one letter')
    .matches(/\d/)
    .withMessage('New password must contain at least one number'),
];

module.exports = {
  registerValidator,
  loginValidator,
  refreshValidator,
  logoutValidator,
  updateProfileValidator,
};
