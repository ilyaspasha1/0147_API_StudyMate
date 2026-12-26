const express = require('express');
const adminController = require('../controllers/admin.controller');
const validate = require('../middleware/validate.middleware');
const { authenticate, requireRole } = require('../middleware/auth.middleware');
const { idParamValidator } = require('../validators/common.validator');
const {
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
} = require('../validators/admin.validator');

const router = express.Router();

router.use(authenticate, requireRole('ADMIN'));

// Dashboard & Activity Monitoring (read-only)
router.get('/dashboard', adminController.dashboard);
router.get('/activity-logs', listActivityLogsValidator, validate, adminController.listActivityLogs);

// Student Account Management
router.get('/students/search', listStudentsValidator, validate, adminController.listStudents);
router.get('/students', listStudentsValidator, validate, adminController.listStudents);
router.get('/students/:id', idParamValidator, validate, adminController.getStudent);
router.put('/students/:id', idParamValidator, updateStudentValidator, validate, adminController.updateStudent);
router.patch(
  '/students/:id/status',
  idParamValidator,
  updateStudentStatusValidator,
  validate,
  adminController.updateStudentStatus
);

// Cross-Student Course Management
router.get('/courses/search', listAdminCoursesValidator, validate, adminController.listCourses);
router.get('/courses', listAdminCoursesValidator, validate, adminController.listCourses);
router.post('/courses', createAdminCourseValidator, validate, adminController.createCourse);
router.get('/courses/:id', idParamValidator, validate, adminController.getCourse);
router.put('/courses/:id', idParamValidator, updateAdminCourseValidator, validate, adminController.updateCourse);
router.delete('/courses/:id', idParamValidator, validate, adminController.deleteCourse);

// Cross-Student Assignment Management
router.get('/assignments/search', listAdminAssignmentsValidator, validate, adminController.listAssignments);
router.get('/assignments', listAdminAssignmentsValidator, validate, adminController.listAssignments);
router.post('/assignments', createAdminAssignmentValidator, validate, adminController.createAssignment);
router.get('/assignments/:id', idParamValidator, validate, adminController.getAssignment);
router.put(
  '/assignments/:id',
  idParamValidator,
  updateAdminAssignmentValidator,
  validate,
  adminController.updateAssignment
);
router.delete('/assignments/:id', idParamValidator, validate, adminController.deleteAssignment);

module.exports = router;
