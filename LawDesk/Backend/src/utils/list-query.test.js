import test from "node:test";
import assert from "node:assert/strict";
import {
  DEFAULT_PAGE_SIZE,
  MAX_PAGE_SIZE,
  parsePageQuery,
  parsePositiveInteger,
} from "./list-query.js";

test("pagination defaults safely and accepts bounded page sizes", () => {
  assert.deepEqual(parsePageQuery({}, { createdAt: "createdAt" }), {
    page: 1,
    pageSize: DEFAULT_PAGE_SIZE,
    sortBy: "createdAt",
    sortOrder: "DESC",
  });
  assert.equal(parsePositiveInteger("100", 10, MAX_PAGE_SIZE), 100);
});

test("pagination rejects invalid, repeated, unsafe, or oversized values", () => {
  for (const value of ["0", "-1", "1.5", "1e3", "101", "9007199254740992", ["1", "2"]]) {
    assert.equal(parsePositiveInteger(value, 1, MAX_PAGE_SIZE), null);
  }
  assert.equal(parsePageQuery({ sortBy: ["name", "email"] }, { name: "name" }), null);
});

test("sorting is allowlisted and direction is normalized", () => {
  const columns = { createdAt: "created_at", name: "name" };
  assert.deepEqual(
    parsePageQuery({ sortBy: "name", sortOrder: "aSc" }, columns),
    { page: 1, pageSize: 10, sortBy: "name", sortOrder: "ASC" },
  );
  assert.equal(parsePageQuery({ sortBy: "passwordHash" }, columns), null);
  assert.equal(parsePageQuery({ sortOrder: "sideways" }, columns), null);
});
