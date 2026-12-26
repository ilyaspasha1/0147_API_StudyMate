const { Op } = require('sequelize');
const { Note, Course } = require('../models');
const { parsePagination, getSearchTerm } = require('../utils/pagination');
const { ensureRecordOwnedBy, ensureCourseOwnedBy } = require('../utils/ownership');

const COURSE_SUMMARY_INCLUDE = {
  model: Course,
  as: 'course',
  attributes: ['id', 'courseName', 'courseCode', 'semester'],
  required: false,
};

async function createNote(userId, payload) {
  let courseId = null;
  if (payload.courseId !== undefined && payload.courseId !== null) {
    await ensureCourseOwnedBy(payload.courseId, userId);
    courseId = payload.courseId;
  }

  const note = await Note.create({
    userId,
    courseId,
    title: payload.title.trim(),
    content: payload.content.trim(),
  });

  return Note.findByPk(note.id, { include: [COURSE_SUMMARY_INCLUDE] });
}

async function listNotes(userId, query = {}) {
  const { page, limit, offset } = parsePagination(query);
  const searchTerm = getSearchTerm(query);
  const where = { userId };

  if (query.courseId) {
    where.courseId = Number(query.courseId);
  }
  if (searchTerm) {
    const pattern = `%${searchTerm}%`;
    where[Op.or] = [
      { title: { [Op.like]: pattern } },
      { content: { [Op.like]: pattern } },
    ];
  }

  const { rows, count } = await Note.findAndCountAll({
    where,
    include: [COURSE_SUMMARY_INCLUDE],
    order: [['updatedAt', 'DESC'], ['id', 'DESC']],
    limit,
    offset,
  });

  return { data: rows, page, limit, total: count };
}

async function getNoteById(userId, noteId) {
  return ensureRecordOwnedBy(Note, noteId, userId, 'Note', {
    include: [COURSE_SUMMARY_INCLUDE],
  });
}

async function updateNote(userId, noteId, payload) {
  const note = await ensureRecordOwnedBy(Note, noteId, userId, 'Note');

  if (payload.courseId !== undefined) {
    if (payload.courseId === null) {
      note.courseId = null;
    } else {
      await ensureCourseOwnedBy(payload.courseId, userId);
      note.courseId = payload.courseId;
    }
  }

  if (payload.title !== undefined) note.title = payload.title.trim();
  if (payload.content !== undefined) note.content = payload.content.trim();

  await note.save();
  return Note.findByPk(note.id, { include: [COURSE_SUMMARY_INCLUDE] });
}

async function deleteNote(userId, noteId) {
  const note = await ensureRecordOwnedBy(Note, noteId, userId, 'Note');
  await note.destroy();
  return { deletedNoteId: note.id };
}

module.exports = {
  createNote,
  listNotes,
  getNoteById,
  updateNote,
  deleteNote,
};
