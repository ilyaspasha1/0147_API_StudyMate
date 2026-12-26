const { body, query } = require('express-validator');
const { ASSIGNMENT_STATUSES } = require('./assignment.validator');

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
    .trim()
    .notEmpty()
    .withMessage('Name cannot be empty')
    .isLength({ min: 2, max: 120 })
    .withMessage('Name must be between 2 and 120 characters'),
  body('email')
    .optional()
    .trim()
    .notEmpty()
    .withMessage('Email cannot be empty')
    .isEmail()
    .withMessage('Must be a valid email address')
    .isLength({ max: 191 })
    .normalizeEmail(),
  body('accountStatus')
    .optional()
    .isIn(ACCOUNT_STATUSES)
    .withMessage(`accountStatus must be one of: ${ACCOUNT_STATUSES.join(', ')}`),
];

const updateStudentStatusValidator = [
  body('accountStatus')
    .notEmpty()
    .withMessage('accountStatus is required')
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
    .trim()
    .notEmpty()
    .withMessage('Course name is required')
    .isLength({ min: 2, max: 150 }),
  body('courseCode')
    .trim()
    .notEmpty()
    .withMessage('Course code is required')
    .isLength({ min: 2, max: 50 }),
  body('semester')
    .trim()
    .notEmpty()
    .withMessage('Semester is required')
    .isLength({ min: 1, max: 50 }),
  body('lecturer').optional({ values: 'null' }).trim().isLength({ max: 120 }),
  body('description').optional({ values: 'null' }).trim().isLength({ max: 2000 }),
];

const updateAdminCourseValidator = [
  body('userId').optional().isInt({ min: 1 }).toInt(),
  body('courseName').optional().trim().notEmpty().isLength({ min: 2, max: 150 }),
  body('courseCode').optional().trim().notEmpty().isLength({ min: 2, max: 50 }),
  body('semester').optional().trim().notEmpty().isLength({ min: 1, max: 50 }),
  body('lecturer').optional({ values: 'null' }).trim().isLength({ max: 120 }),
  body('description').optional({ values: 'null' }).trim().isLength({ max: 2000 }),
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
    .trim()
    .notEmpty()
    .withMessage('Title is required')
    .isLength({ min: 2, max: 200 }),
  body('dueDate')
    .notEmpty()
    .withMessage('Due date is required')
    .isISO8601()
    .withMessage('Due date must be a valid ISO-8601 date/time'),
  body('status').optional().isIn(ASSIGNMENT_STATUSES),
  body('description').optional({ values: 'null' }).trim().isLength({ max: 5000 }),
  body('attachmentRef').optional({ values: 'null' }).trim().isLength({ max: 500 }),
];

const updateAdminAssignmentValidator = [
  body('courseId').optional().isInt({ min: 1 }).toInt(),
  body('userId').optional().isInt({ min: 1 }).toInt(),
  body('title').optional().trim().notEmpty().isLength({ min: 2, max: 200 }),
  body('dueDate').optional().isISO8601(),
  body('status').optional().isIn(ASSIGNMENT_STATUSES),
  body('description').optional({ values: 'null' }).trim().isLength({ max: 5000 }),
  body('attachmentRef').optional({ values: 'null' }).trim().isLength({ max: 500 }),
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
