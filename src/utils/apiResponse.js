function sendSuccess(res, { message = 'OK', data = null, statusCode = 200, meta = null } = {}) {
  const payload = {
    success: true,
    message,
    data,
  };
  if (meta !== null) {
    payload.meta = meta;
  }
  return res.status(statusCode).json(payload);
}

function sendCreated(res, { message = 'Created', data = null } = {}) {
  return sendSuccess(res, { message, data, statusCode: 201 });
}

function sendPaginated(res, { message = 'OK', data = [], page, limit, total } = {}) {
  const totalPages = Math.max(1, Math.ceil(total / limit));
  return sendSuccess(res, {
    message,
    data,
    statusCode: 200,
    meta: {
      page,
      limit,
      total,
      totalPages,
      hasNextPage: page < totalPages,
      hasPrevPage: page > 1,
    },
  });
}

function sendError(res, { message = 'Internal server error', statusCode = 500, errors = null, data = null } = {}) {
  const payload = {
    success: false,
    message,
  };
  if (errors !== null && errors !== undefined) {
    payload.errors = errors;
  }
  if (data !== null && data !== undefined) {
    payload.data = data;
  }
  return res.status(statusCode).json(payload);
}

module.exports = {
  sendSuccess,
  sendCreated,
  sendPaginated,
  sendError,
};
