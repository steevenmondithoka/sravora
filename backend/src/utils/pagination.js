export function parsePagination(
  query = {},
  {
    defaultLimit = 20,
    maxLimit = 100,
    allowedSortFields = ["createdAt"],
    defaultSortField = "createdAt",
    defaultOrder = "desc",
  } = {},
) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const rawLimit = Number.parseInt(query.limit, 10) || defaultLimit;
  const limit = Math.min(Math.max(1, rawLimit), maxLimit);
  const skip = (page - 1) * limit;

  const sortBy = allowedSortFields.includes(query.sortBy)
    ? query.sortBy
    : defaultSortField;
  const sortOrder =
    query.sortOrder === "asc"
      ? 1
      : query.sortOrder === "desc"
        ? -1
        : defaultOrder === "asc"
          ? 1
          : -1;

  return {
    page,
    limit,
    skip,
    sort: { [sortBy]: sortOrder },
  };
}

export function buildPaginationMeta({ page, limit, total }) {
  return {
    page,
    limit,
    total,
    totalPages: Math.max(1, Math.ceil(total / limit)),
  };
}
