const { body, query } = require('express-validator');

const optionalCourseId = body('courseId')
  .optional({ values: 'null' })
  .isInt({ min: 1 })
  .withMessage('courseId must be a positive integer or null')
  .toInt();

const createResourceValidator = [
  body('title')
    .exists({ values: 'null' })
    .withMessage('Title is required')
    .bail()
    .isString()
    .withMessage('Title must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 2, max: 200 })
    .withMessage('Title must be between 2 and 200 characters'),
  body('description')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Description must be a string')
    .bail()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description must not exceed 2000 characters'),
  body('fileName')
    .exists({ values: 'null' })
    .withMessage('fileName is required')
    .bail()
    .isString()
    .withMessage('fileName must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('fileName is required')
    .isLength({ max: 255 })
    .withMessage('fileName must not exceed 255 characters'),
  body('fileType')
    .exists({ values: 'null' })
    .withMessage('fileType is required')
    .bail()
    .isString()
    .withMessage('fileType must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('fileType is required')
    .isLength({ max: 100 })
    .withMessage('fileType must not exceed 100 characters'),
  body('localUri')
    .exists({ values: 'null' })
    .withMessage('localUri is required')
    .bail()
    .isString()
    .withMessage('localUri must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('localUri is required')
    .isLength({ max: 1000 })
    .withMessage('localUri must not exceed 1000 characters'),
  optionalCourseId,
];

const updateResourceValidator = [
  body('title')
    .optional()
    .isString()
    .withMessage('Title must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Title cannot be empty')
    .isLength({ min: 2, max: 200 })
    .withMessage('Title must be between 2 and 200 characters'),
  body('description')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Description must be a string')
    .bail()
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description must not exceed 2000 characters'),
  body('fileName')
    .optional()
    .isString()
    .withMessage('fileName must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('fileName cannot be empty')
    .isLength({ max: 255 })
    .withMessage('fileName must not exceed 255 characters'),
  body('fileType')
    .optional()
    .isString()
    .withMessage('fileType must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('fileType cannot be empty')
    .isLength({ max: 100 })
    .withMessage('fileType must not exceed 100 characters'),
  body('localUri')
    .optional()
    .isString()
    .withMessage('localUri must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('localUri cannot be empty')
    .isLength({ max: 1000 })
    .withMessage('localUri must not exceed 1000 characters'),
  optionalCourseId,
];

const listResourcesValidator = [
  query('search').optional().isString().isLength({ max: 200 }),
  query('q').optional().isString().isLength({ max: 200 }),
  query('courseId').optional().isInt({ min: 1 }).toInt(),
  query('fileType').optional().isString().isLength({ max: 100 }),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];

module.exports = {
  createResourceValidator,
  updateResourceValidator,
  listResourcesValidator,
};
