const express = require('express');
const authController = require('../controllers/auth.controller');
const validate = require('../middleware/validate.middleware');
const { authenticate } = require('../middleware/auth.middleware');
const { updateProfileValidator } = require('../validators/auth.validator');

const router = express.Router();

router.use(authenticate);

router.get('/', authController.getProfile);
router.put('/', updateProfileValidator, validate, authController.updateProfile);

module.exports = router;
