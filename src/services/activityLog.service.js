const { Op } = require('sequelize');
const { ActivityLog, User } = require('../models');
const { parsePagination, getSearchTerm } = require('../utils/pagination');

const ACTOR_INCLUDE = {
  model: User,
  as: 'actor',
  attributes: ['id', 'name', 'email', 'role'],
};

async function recordActivity({
  actorUserId,
  actionType,
  targetType,
  targetId,
  description,
  transaction = undefined,
}) {
  return ActivityLog.create(
    {
      actorUserId,
      actionType,
      targetType,
      targetId,
      description,
      createdAt: new Date(),
    },
    { transaction }
  );
}

async function listActivityLogs(query = {}) {
  const { page, limit, offset } = parsePagination(query);
  const searchTerm = getSearchTerm(query);
  const where = {};

  if (query.actionType && query.actionType.trim()) {
    where.actionType = query.actionType.trim();
  }
  if (query.targetType && query.targetType.trim()) {
    where.targetType = query.targetType.trim().toUpperCase();
  }
  if (query.actorUserId) {
    where.actorUserId = Number(query.actorUserId);
  }
  if (searchTerm) {
    const pattern = `%${searchTerm}%`;
    where[Op.or] = [
      { actionType: { [Op.like]: pattern } },
      { description: { [Op.like]: pattern } },
    ];
  }

  const { rows, count } = await ActivityLog.findAndCountAll({
    where,
    include: [ACTOR_INCLUDE],
    order: [['createdAt', 'DESC'], ['id', 'DESC']],
    limit,
    offset,
  });

  return { data: rows, page, limit, total: count };
}

async function getRecentActivities(limit = 10) {
  return ActivityLog.findAll({
    include: [ACTOR_INCLUDE],
    order: [['createdAt', 'DESC'], ['id', 'DESC']],
    limit,
  });
}

module.exports = {
  recordActivity,
  listActivityLogs,
  getRecentActivities,
};
