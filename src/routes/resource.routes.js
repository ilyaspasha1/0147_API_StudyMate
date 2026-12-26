const express = require('express');
const resourceController = require('../controllers/resource.controller');
const validate = require('../middleware/validate.middleware');
const { authenticate, requireRole } = require('../middleware/auth.middleware');
const { idParamValidator } = require('../validators/common.validator');
const {
  createResourceValidator,
  updateResourceValidator,
  listResourcesValidator,
} = require('../validators/resource.validator');

const router = express.Router();

router.use(authenticate, requireRole('STUDENT'));

router.get('/search', listResourcesValidator, validate, resourceController.list);
router.get('/', listResourcesValidator, validate, resourceController.list);
router.post('/', createResourceValidator, validate, resourceController.create);
router.get('/:id', idParamValidator, validate, resourceController.getById);
router.put('/:id', idParamValidator, updateResourceValidator, validate, resourceController.update);
router.delete('/:id', idParamValidator, validate, resourceController.remove);

module.exports = router;
