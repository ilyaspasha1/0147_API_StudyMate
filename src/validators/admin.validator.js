const { body, query } = require('express-validator');
const { ASSIGNMENT_STATUSES } = require('./assignment.validator');
const { normalizeEmail } = require('../utils/email');

const ACCOUNT_STATUSES = ['ACTIVE', 'INACTIVE'];
const TARGET_TYPES = ['USER', 'COURSE', 'ASSIGNMENT'];

const listStudentsValidator = [
  query('search').optional().isString().isLength({ max: 150 }),
  query('q').optional().isString().isLength({ max: 150 }),
  query('status').optional().isIn(ACCOUNT_STATUSES),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];

const updateStudentValidator = [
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
  body('email')
    .optional()
    .isString()
    .withMessage('Email must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Email cannot be empty')
    .isEmail()
    .withMessage('Must be a valid email address')
    .isLength({ max: 191 })
    .customSanitizer(normalizeEmail),
  body('accountStatus')
    .optional()
    .isString()
    .withMessage('accountStatus must be a string')
    .bail()
    .isIn(ACCOUNT_STATUSES)
    .withMessage(`accountStatus must be one of: ${ACCOUNT_STATUSES.join(', ')}`),
];

const updateStudentStatusValidator = [
  body('accountStatus')
    .exists({ values: 'null' })
    .withMessage('accountStatus is required')
    .bail()
    .isString()
    .withMessage('accountStatus must be a string')
    .bail()
    .isIn(ACCOUNT_STATUSES)
    .withMessage(`accountStatus must be one of: ${ACCOUNT_STATUSES.join(', ')}`),
];

const listAdminCoursesValidator = [
  query('search').optional().isString().isLength({ max: 150 }),
  query('q').optional().isString().isLength({ max: 150 }),
  query('userId').optional().isInt({ min: 1 }).toInt(),
  query('semester').optional().isString().isLength({ max: 50 }),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];

const createAdminCourseValidator = [
  body('userId')
    .notEmpty()
    .withMessage('userId (target student ID) is required')
    .isInt({ min: 1 })
    .withMessage('userId must be a positive integer')
    .toInt(),
  body('courseName')
    .exists({ values: 'null' })
    .withMessage('Course name is required')
    .bail()
    .isString()
    .withMessage('Course name must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Course name is required')
    .isLength({ min: 2, max: 150 }),
  body('courseCode')
    .exists({ values: 'null' })
    .withMessage('Course code is required')
    .bail()
    .isString()
    .withMessage('Course code must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Course code is required')
    .isLength({ min: 2, max: 50 }),
  body('semester')
    .exists({ values: 'null' })
    .withMessage('Semester is required')
    .bail()
    .isString()
    .withMessage('Semester must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('Semester is required')
    .isLength({ min: 1, max: 50 }),
  body('lecturer')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Lecturer name must be a string')
    .bail()
    .trim()
    .isLength({ max: 120 }),
  body('description')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Description must be a string')
    .bail()
    .trim()
    .isLength({ max: 2000 }),
];

const updateAdminCourseValidator = [
  body('userId').optional().isInt({ min: 1 }).toInt(),
  body('courseName')
    .optional()
    .isString()
    .withMessage('Course name must be a string')
    .bail()
    .trim()
    .notEmpty()
    .isLength({ min: 2, max: 150 }),
  body('courseCode')
    .optional()
    .isString()
    .withMessage('Course code must be a string')
    .bail()
    .trim()
    .notEmpty()
    .isLength({ min: 2, max: 50 }),
  body('semester')
    .optional()
    .isString()
    .withMessage('Semester must be a string')
    .bail()
    .trim()
    .notEmpty()
    .isLength({ min: 1, max: 50 }),
  body('lecturer')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Lecturer name must be a string')
    .bail()
    .trim()
    .isLength({ max: 120 }),
  body('description')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Description must be a string')
    .bail()
    .trim()
    .isLength({ max: 2000 }),
];

const listAdminAssignmentsValidator = [
  query('search').optional().isString().isLength({ max: 200 }),
  query('q').optional().isString().isLength({ max: 200 }),
  query('userId').optional().isInt({ min: 1 }).toInt(),
  query('courseId').optional().isInt({ min: 1 }).toInt(),
  query('status').optional().isIn(ASSIGNMENT_STATUSES),
  query('dueFrom').optional().isISO8601(),
  query('dueTo').optional().isISO8601(),
  query('sortBy').optional().isIn(['dueDate', 'updatedAt', 'title', 'createdAt']),
  query('order').optional().isIn(['ASC', 'DESC', 'asc', 'desc']),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];

const createAdminAssignmentValidator = [
  body('courseId')
    .notEmpty()
    .withMessage('courseId is required')
    .isInt({ min: 1 })
    .withMessage('courseId must be a positive integer')
    .toInt(),
  body('userId')
    .optional()
    .isInt({ min: 1 })
    .withMessage('userId must be a positive integer')
    .toInt(),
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
    .isLength({ min: 2, max: 200 }),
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
    .isIn(ASSIGNMENT_STATUSES),
  body('description')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Description must be a string')
    .bail()
    .trim()
    .isLength({ max: 5000 }),
  body('attachmentRef')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Attachment reference must be a string')
    .bail()
    .trim()
    .isLength({ max: 500 }),
];

const updateAdminAssignmentValidator = [
  body('courseId').optional().isInt({ min: 1 }).toInt(),
  body('userId').optional().isInt({ min: 1 }).toInt(),
  body('title')
    .optional()
    .isString()
    .withMessage('Title must be a string')
    .bail()
    .trim()
    .notEmpty()
    .isLength({ min: 2, max: 200 }),
  body('dueDate')
    .optional()
    .isString()
    .withMessage('Due date must be a string')
    .bail()
    .trim()
    .isISO8601(),
  body('status')
    .optional()
    .isString()
    .withMessage('Status must be a string')
    .bail()
    .isIn(ASSIGNMENT_STATUSES),
  body('description')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Description must be a string')
    .bail()
    .trim()
    .isLength({ max: 5000 }),
  body('attachmentRef')
    .optional({ values: 'null' })
    .isString()
    .withMessage('Attachment reference must be a string')
    .bail()
    .trim()
    .isLength({ max: 500 }),
];

const listActivityLogsValidator = [
  query('search').optional().isString().isLength({ max: 150 }),
  query('q').optional().isString().isLength({ max: 150 }),
  query('actionType').optional().isString().isLength({ max: 60 }),
  query('targetType').optional().isIn(TARGET_TYPES),
  query('actorUserId').optional().isInt({ min: 1 }).toInt(),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];

module.exports = {
  listStudentsValidator,
  updateStudentValidator,
  updateStudentStatusValidator,
  listAdminCoursesValidator,
  createAdminCourseValidator,
  updateAdminCourseValidator,
  listAdminAssignmentsValidator,
  createAdminAssignmentValidator,
  updateAdminAssignmentValidator,
  listActivityLogsValidator,
};
