const { body, query } = require('express-validator');

const optionalCourseId = body('courseId')
  .optional({ values: 'null' })
  .isInt({ min: 1 })
  .withMessage('courseId must be a positive integer or null')
  .toInt();

const createNoteValidator = [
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
    .isLength({ min: 1, max: 200 })
    .withMessage('Title must not exceed 200 characters'),
  body('content')
    .exists({ values: 'null' })
    .withMessage('Content is required')
    .bail()
    .isString()
    .withMessage('Content must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Content is required')
    .isLength({ max: 100000 })
    .withMessage('Content must not exceed 100000 characters'),
  optionalCourseId,
];

const updateNoteValidator = [
  body('title')
    .optional()
    .isString()
    .withMessage('Title must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Title cannot be empty')
    .isLength({ min: 1, max: 200 })
    .withMessage('Title must not exceed 200 characters'),
  body('content')
    .optional()
    .isString()
    .withMessage('Content must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Content cannot be empty')
    .isLength({ max: 100000 })
    .withMessage('Content must not exceed 100000 characters'),
  optionalCourseId,
];

const listNotesValidator = [
  query('search').optional().isString().isLength({ max: 200 }),
  query('q').optional().isString().isLength({ max: 200 }),
  query('courseId').optional().isInt({ min: 1 }).toInt(),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];

module.exports = {
  createNoteValidator,
  updateNoteValidator,
  listNotesValidator,
};
