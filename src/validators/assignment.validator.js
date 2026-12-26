const { body, query } = require('express-validator');

const ASSIGNMENT_STATUSES = ['Planned', 'In Progress', 'Completed'];
const SORT_FIELDS = ['dueDate', 'updatedAt', 'title', 'createdAt'];

const createAssignmentValidator = [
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
  body('courseId')
    .notEmpty()
    .withMessage('courseId is required')
    .isInt({ min: 1 })
    .withMessage('courseId must be a positive integer')
    .toInt(),
  body('dueDate')
    .exists({ values: 'null' })
    .withMessage('Due date is required')
    .bail()
    .isString()
    .withMessage('Due date must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Due date is required')
    .isISO8601()
    .withMessage('Due date must be a valid ISO-8601 date/time'),
  body('status')
    .optional()
    .isString()
    .withMessage('Status must be a string')
    .bail()
    .isIn(ASSIGNMENT_STATUSES)
    .withMessage(`Status must be one of: ${ASSIGNMENT_STATUSES.join(', ')}`),
  body('description')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Description must be a string')
    .bail()
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Description must not exceed 5000 characters'),
  body('attachmentRef')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Attachment reference must be a string')
    .bail()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Attachment reference must not exceed 500 characters'),
];

const updateAssignmentValidator = [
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
  body('courseId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('courseId must be a positive integer')
    .toInt(),
  body('dueDate')
    .optional()
    .isString()
    .withMessage('Due date must be a string')
    .bail()
    .trim()
    .isISO8601()
    .withMessage('Due date must be a valid ISO-8601 date/time'),
  body('status')
    .optional()
    .isString()
    .withMessage('Status must be a string')
    .bail()
    .isIn(ASSIGNMENT_STATUSES)
    .withMessage(`Status must be one of: ${ASSIGNMENT_STATUSES.join(', ')}`),
  body('description')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Description must be a string')
    .bail()
    .trim()
    .isLength({ max: 5000 })
    .withMessage('Description must not exceed 5000 characters'),
  body('attachmentRef')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Attachment reference must be a string')
    .bail()
    .trim()
    .isLength({ max: 500 })
    .withMessage('Attachment reference must not exceed 500 characters'),
];

const listAssignmentsValidator = [
  query('search').optional().isString().isLength({ max: 200 }),
  query('q').optional().isString().isLength({ max: 200 }),
  query('courseId').optional().isInt({ min: 1 }).toInt(),
  query('status').optional().isIn(ASSIGNMENT_STATUSES),
  query('dueFrom').optional().isISO8601().withMessage('dueFrom must be a valid ISO-8601 date'),
  query('dueTo').optional().isISO8601().withMessage('dueTo must be a valid ISO-8601 date'),
  query('sortBy').optional().isIn(SORT_FIELDS),
  query('order').optional().isIn(['ASC', 'DESC', 'asc', 'desc']),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];

module.exports = {
  ASSIGNMENT_STATUSES,
  createAssignmentValidator,
  updateAssignmentValidator,
  listAssignmentsValidator,
};
