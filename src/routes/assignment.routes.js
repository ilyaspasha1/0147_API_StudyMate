const express = require('express');
const assignmentController = require('../controllers/assignment.controller');
const validate = require('../middleware/validate.middleware');
const { authenticate, requireRole } = require('../middleware/auth.middleware');
const { idParamValidator } = require('../validators/common.validator');
const {
  createAssignmentValidator,
  updateAssignmentValidator,
  listAssignmentsValidator,
} = require('../validators/assignment.validator');

const router = express.Router();

router.use(authenticate, requireRole('STUDENT'));

router.get('/search', listAssignmentsValidator, validate, assignmentController.list);
router.get('/', listAssignmentsValidator, validate, assignmentController.list);
router.post('/', createAssignmentValidator, validate, assignmentController.create);
router.get('/:id', idParamValidator, validate, assignmentController.getById);
router.put('/:id', idParamValidator, updateAssignmentValidator, validate, assignmentController.update);
router.delete('/:id', idParamValidator, validate, assignmentController.remove);

module.exports = router;
