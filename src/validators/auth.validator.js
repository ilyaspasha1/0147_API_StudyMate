const { body } = require('express-validator');
const { normalizeEmail } = require('../utils/email');

const passwordRule = (field) =>
  body(field)
    .exists({ values: 'null' })
    .withMessage(`${field} is required`)
    .bail()
    .isString()
    .withMessage(`${field} must be a string`)
    .bail()
    .isLength({ min: 8, max: 128 })
    .withMessage(`${field} must be between 8 and 128 characters`)
    .matches(/[A-Za-z]/)
    .withMessage(`${field} must contain at least one letter`)
    .matches(/\d/)
    .withMessage(`${field} must contain at least one number`);

const registerValidator = [
  body('name')
    .exists({ values: 'null' })
    .withMessage('Name is required')
    .bail()
    .isString()
    .withMessage('Name must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Name is required')
    .isLength({ min: 2, max: 120 })
    .withMessage('Name must be between 2 and 120 characters'),
  body('email')
    .exists({ values: 'null' })
    .withMessage('Email is required')
    .bail()
    .isString()
    .withMessage('Email must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Must be a valid email address')
    .isLength({ max: 191 })
    .withMessage('Email must not exceed 191 characters')
    .customSanitizer(normalizeEmail),
  passwordRule('password'),
];

const loginValidator = [
  body('email')
    .exists({ values: 'null' })
    .withMessage('Email is required')
    .bail()
    .isString()
    .withMessage('Email must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Email is required')
    .isEmail()
    .withMessage('Must be a valid email address')
    .customSanitizer(normalizeEmail),
  body('password')
    .exists({ values: 'null' })
    .withMessage('Password is required')
    .bail()
    .isString()
    .withMessage('Password must be a string')
    .bail()
    .notEmpty()
    .withMessage('Password is required'),
];

const refreshValidator = [
  body('refreshToken')
    .exists({ values: 'null' })
    .withMessage('Refresh token is required')
    .bail()
    .isString()
    .withMessage('Refresh token must be a string')
    .bail()
    .notEmpty()
    .withMessage('Refresh token is required'),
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
    .isString()
    .withMessage('Name must be a string')
    .bail()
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
    .bail()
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
