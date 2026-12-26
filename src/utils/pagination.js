function parsePagination(query = {}) {
  const rawPage = Number.parseInt(query.page, 10);
  const rawLimit = Number.parseInt(query.limit, 10);

  const page = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
  const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 20;
  const offset = (page - 1) * limit;

  return { page, limit, offset };
}

function getSearchTerm(query = {}) {
  const raw = typeof query.search === 'string' && query.search.trim().length > 0
    ? query.search
    : typeof query.q === 'string'
      ? query.q
      : '';
  return raw.trim();
}

module.exports = { parsePagination, getSearchTerm };
