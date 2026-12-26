const { body, query } = require('express-validator');

const SCHEDULE_STATUSES = ['Planned', 'Completed', 'Cancelled'];
const TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)(:[0-5]\d)?$/;
const DATE_ONLY_REGEX = /^\d{4}-\d{2}-\d{2}$/;

const optionalCourseId = body('courseId')
  .optional({ values: 'null' })
  .isInt({ min: 1 })
  .withMessage('courseId must be a positive integer or null')
  .toInt();

function isValidCalendarDate(value) {
  if (!DATE_ONLY_REGEX.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().slice(0, 10) === value;
}

const createScheduleValidator = [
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
  body('sessionDate')
    .exists({ values: 'null' })
    .withMessage('sessionDate is required')
    .bail()
    .isString()
    .withMessage('sessionDate must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('sessionDate is required')
    .custom((value) => {
      if (!isValidCalendarDate(value)) {
        throw new Error('sessionDate must be a valid YYYY-MM-DD date');
      }
      return true;
    }),
  body('startTime')
    .exists({ values: 'null' })
    .withMessage('startTime is required')
    .bail()
    .isString()
    .withMessage('startTime must be a string')
    .bail()
    .trim()
    .notEmpty()
    .withMessage('startTime is required')
    .matches(TIME_REGEX)
    .withMessage('startTime must be a valid 24-hour time (HH:mm or HH:mm:ss)'),
  body('duration')
    .notEmpty()
    .withMessage('duration is required')
    .isInt({ min: 1, max: 1440 })
    .withMessage('duration must be a positive integer between 1 and 1440 minutes')
    .toInt(),
  body('status')
    .optional()
    .isString()
    .withMessage('status must be a string')
    .bail()
    .isIn(SCHEDULE_STATUSES)
    .withMessage(`status must be one of: ${SCHEDULE_STATUSES.join(', ')}`),
  optionalCourseId,
];

const updateScheduleValidator = [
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
  body('sessionDate')
    .optional()
    .isString()
    .withMessage('sessionDate must be a string')
    .bail()
    .trim()
    .custom((value) => {
      if (!isValidCalendarDate(value)) {
        throw new Error('sessionDate must be a valid YYYY-MM-DD date');
      }
      return true;
    }),
  body('startTime')
    .optional()
    .isString()
    .withMessage('startTime must be a string')
    .bail()
    .trim()
    .matches(TIME_REGEX)
    .withMessage('startTime must be a valid 24-hour time (HH:mm or HH:mm:ss)'),
  body('duration')
    .optional()
    .isInt({ min: 1, max: 1440 })
    .withMessage('duration must be a positive integer between 1 and 1440 minutes')
    .toInt(),
  body('status')
    .optional()
    .isString()
    .withMessage('status must be a string')
    .bail()
    .isIn(SCHEDULE_STATUSES)
    .withMessage(`status must be one of: ${SCHEDULE_STATUSES.join(', ')}`),
  optionalCourseId,
];

const listSchedulesValidator = [
  query('search').optional().isString().isLength({ max: 200 }),
  query('q').optional().isString().isLength({ max: 200 }),
  query('courseId').optional().isInt({ min: 1 }).toInt(),
  query('date')
    .optional()
    .isString()
    .custom((value) => {
      if (!isValidCalendarDate(value)) {
        throw new Error('date must be a valid YYYY-MM-DD date');
      }
      return true;
    }),
  query('dateFrom')
    .optional()
    .isString()
    .custom((value) => {
      if (!isValidCalendarDate(value)) {
        throw new Error('dateFrom must be a valid YYYY-MM-DD date');
      }
      return true;
    }),
  query('dateTo')
    .optional()
    .isString()
    .custom((value) => {
      if (!isValidCalendarDate(value)) {
        throw new Error('dateTo must be a valid YYYY-MM-DD date');
      }
      return true;
    }),
  query('status').optional().isIn(SCHEDULE_STATUSES),
  query('page').optional().isInt({ min: 1 }).toInt(),
  query('limit').optional().isInt({ min: 1, max: 100 }).toInt(),
];

module.exports = {
  SCHEDULE_STATUSES,
  createScheduleValidator,
  updateScheduleValidator,
  listSchedulesValidator,
};
