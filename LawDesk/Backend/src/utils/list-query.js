export const DEFAULT_PAGE_SIZE = 10;
export const MAX_PAGE_SIZE = 100;
export const MAX_PAGE = 1_000_000;

export function parsePositiveInteger(value, fallback, maximum = Number.MAX_SAFE_INTEGER) {
  if (value === undefined || value === "") return fallback;
  if (typeof value !== "string" && typeof value !== "number") return null;
  if (!/^\d+$/.test(String(value))) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed > 0 && parsed <= maximum
    ? parsed
    : null;
}

export function parsePageQuery(query, sortColumns, defaults = {}) {
  const page = parsePositiveInteger(query.page, 1, MAX_PAGE);
  const pageSize = parsePositiveInteger(
    query.pageSize,
    DEFAULT_PAGE_SIZE,
    MAX_PAGE_SIZE,
  );
  const sortBy = query.sortBy ?? defaults.sortBy ?? "createdAt";
  const sortOrder = String(query.sortOrder ?? defaults.sortOrder ?? "desc").toLowerCase();
  if (
    page === null ||
    pageSize === null ||
    typeof sortBy !== "string" ||
    !Object.hasOwn(sortColumns, sortBy) ||
    !["asc", "desc"].includes(sortOrder)
  ) return null;

  return {
    page,
    pageSize,
    sortBy: sortColumns[sortBy],
    sortOrder: sortOrder.toUpperCase(),
  };
}
