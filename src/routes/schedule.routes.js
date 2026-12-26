const express = require('express');
const scheduleController = require('../controllers/schedule.controller');
const validate = require('../middleware/validate.middleware');
const { authenticate, requireRole } = require('../middleware/auth.middleware');
const { idParamValidator } = require('../validators/common.validator');
const {
  createScheduleValidator,
  updateScheduleValidator,
  listSchedulesValidator,
} = require('../validators/schedule.validator');

const router = express.Router();

router.use(authenticate, requireRole('STUDENT'));

router.get('/search', listSchedulesValidator, validate, scheduleController.list);
router.get('/', listSchedulesValidator, validate, scheduleController.list);
router.post('/', createScheduleValidator, validate, scheduleController.create);
router.get('/:id', idParamValidator, validate, scheduleController.getById);
router.put('/:id', idParamValidator, updateScheduleValidator, validate, scheduleController.update);
router.delete('/:id', idParamValidator, validate, scheduleController.remove);

module.exports = router;
