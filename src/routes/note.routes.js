const express = require('express');
const noteController = require('../controllers/note.controller');
const validate = require('../middleware/validate.middleware');
const { authenticate, requireRole } = require('../middleware/auth.middleware');
const { idParamValidator } = require('../validators/common.validator');
const {
  createNoteValidator,
  updateNoteValidator,
  listNotesValidator,
} = require('../validators/note.validator');

const router = express.Router();

router.use(authenticate, requireRole('STUDENT'));

router.get('/search', listNotesValidator, validate, noteController.list);
router.get('/', listNotesValidator, validate, noteController.list);
router.post('/', createNoteValidator, validate, noteController.create);
router.get('/:id', idParamValidator, validate, noteController.getById);
router.put('/:id', idParamValidator, updateNoteValidator, validate, noteController.update);
router.delete('/:id', idParamValidator, validate, noteController.remove);

module.exports = router;
