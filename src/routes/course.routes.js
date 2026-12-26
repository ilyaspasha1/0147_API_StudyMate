const express = require('express');
const courseController = require('../controllers/course.controller');
const validate = require('../middleware/validate.middleware');
const { authenticate, requireRole } = require('../middleware/auth.middleware');
const { idParamValidator } = require('../validators/common.validator');
const {
  createCourseValidator,
  updateCourseValidator,
  listCoursesValidator,
} = require('../validators/course.validator');

const router = express.Router();

router.use(authenticate, requireRole('STUDENT'));

router.get('/search', listCoursesValidator, validate, courseController.list);
router.get('/', listCoursesValidator, validate, courseController.list);
router.post('/', createCourseValidator, validate, courseController.create);
router.get('/:id', idParamValidator, validate, courseController.getById);
router.put('/:id', idParamValidator, updateCourseValidator, validate, courseController.update);
router.delete('/:id', idParamValidator, validate, courseController.remove);

module.exports = router;
