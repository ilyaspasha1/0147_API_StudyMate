const express = require('express');
const dashboardController = require('../controllers/dashboard.controller');
const { authenticate, requireRole } = require('../middleware/auth.middleware');

const router = express.Router();

router.use(authenticate, requireRole('STUDENT'));
router.get('/', dashboardController.getDashboard);

module.exports = router;
