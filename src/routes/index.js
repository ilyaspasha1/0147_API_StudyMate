const express = require('express');
const { sendSuccess } = require('../utils/apiResponse');

const authRoutes = require('./auth.routes');
const profileRoutes = require('./profile.routes');
const dashboardRoutes = require('./dashboard.routes');
const courseRoutes = require('./course.routes');
const assignmentRoutes = require('./assignment.routes');
const noteRoutes = require('./note.routes');
const scheduleRoutes = require('./schedule.routes');
const resourceRoutes = require('./resource.routes');
const adminRoutes = require('./admin.routes');

const router = express.Router();

router.get('/health', (req, res) => {
  return sendSuccess(res, {
    message: 'StudyMate API is running',
    data: {
      status: 'ok',
      service: 'studymate-api',
      timestamp: new Date().toISOString(),
    },
  });
});

router.use('/auth', authRoutes);
router.use('/profile', profileRoutes);
router.use('/dashboard', dashboardRoutes);
router.use('/courses', courseRoutes);
router.use('/assignments', assignmentRoutes);
router.use('/notes', noteRoutes);
router.use('/schedules', scheduleRoutes);
router.use('/resources', resourceRoutes);
router.use('/admin', adminRoutes);

module.exports = router;
