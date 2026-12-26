const asyncHandler = require('../utils/asyncHandler');
const { sendCreated, sendSuccess, sendPaginated } = require('../utils/apiResponse');
const noteService = require('../services/note.service');

const create = asyncHandler(async (req, res) => {
  const data = await noteService.createNote(req.user.id, req.body);
  return sendCreated(res, {
    message: 'Note created successfully',
    data,
  });
});

const list = asyncHandler(async (req, res) => {
  const result = await noteService.listNotes(req.user.id, req.query);
  return sendPaginated(res, {
    message: 'Notes retrieved successfully',
    data: result.data,
    page: result.page,
    limit: result.limit,
    total: result.total,
  });
});

const getById = asyncHandler(async (req, res) => {
  const data = await noteService.getNoteById(req.user.id, req.params.id);
  return sendSuccess(res, {
    message: 'Note retrieved successfully',
    data,
  });
});

const update = asyncHandler(async (req, res) => {
  const data = await noteService.updateNote(req.user.id, req.params.id, req.body);
  return sendSuccess(res, {
    message: 'Note updated successfully',
    data,
  });
});

const remove = asyncHandler(async (req, res) => {
  const data = await noteService.deleteNote(req.user.id, req.params.id);
  return sendSuccess(res, {
    message: 'Note deleted successfully',
    data,
  });
});

module.exports = {
  create,
  list,
  getById,
  update,
  remove,
};
