const express = require('express');
const authController = require('../controllers/auth.controller');
const validate = require('../middleware/validate.middleware');
const { optionalAuthenticate } = require('../middleware/auth.middleware');
const {
  registerValidator,
  loginValidator,
  refreshValidator,
  logoutValidator,
} = require('../validators/auth.validator');

const router = express.Router();

router.post('/register', registerValidator, validate, authController.register);
router.post('/login', loginValidator, validate, authController.login);
router.post('/refresh', refreshValidator, validate, authController.refresh);
router.post('/logout', optionalAuthenticate, logoutValidator, validate, authController.logout);

module.exports = router;
