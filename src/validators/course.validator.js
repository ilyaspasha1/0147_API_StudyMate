const { body, query } = require('express-validator');

const createCourseValidator = [
  body('courseName')
    .trim()
    .notEmpty()
    .withMessage('Course name is required')
    .isLength({ min: 2, max: 150 })
    .withMessage('Course name must be between 2 and 150 characters'),
  body('courseCode')
    .trim()
    .notEmpty()
    .withMessage('Course code is required')
    .isLength({ min: 2, max: 50 })
    .withMessage('Course code must be between 2 and 50 characters'),
  body('semester')
    .trim()
    .notEmpty()
    .withMessage('Semester is required')
    .isLength({ min: 1, max: 50 })
    .withMessage('Semester must not exceed 50 characters'),
  body('lecturer')
    .optional({ values: 'null' })
    .trim()
    .isLength({ max: 120 })
    .withMessage('Lecturer name must not exceed 120 characters'),
  body('description')
    .optional({ values: 'null' })
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description must not exceed 2000 characters'),
];

const updateCourseValidator = [
  body('courseName')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Course name cannot be empty')
    .isLength({ min: 2, max: 150 })
    .withMessage('Course name must be between 2 and 150 characters'),
  body('courseCode')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Course code cannot be empty')
    .isLength({ min: 2, max: 50 })
    .withMessage('Course code must be between 2 and 50 characters'),
  body('semester')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Semester cannot be empty')
    .isLength({ min: 1, max: 50 })
    .withMessage('Semester must not exceed 50 characters'),
  body('lecturer')
    .optional({ values: 'null' })
    .trim()
    .isLength({ max: 120 })
    .withMessage('Lecturer name must not exceed 120 characters'),
  body('description')
    .optional({ values: 'null' })
    .trim()
    .isLength({ max: 2000 })
    .withMessage('Description must not exceed 2000 characters'),
];

const listCoursesValidator = [
  query('search').optional().isString().isLength({ max: 150 }),
  query('q').optional().isString().isLength({ max: 150 }),
  query('semester').optional().isString().isLength({ max: 50 }),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];

module.exports = {
  createCourseValidator,
  updateCourseValidator,
  listCoursesValidator,
};
