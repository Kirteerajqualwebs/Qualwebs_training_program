import test from "node:test";
import assert from "node:assert/strict";
import { down, up } from "../migrations/20261218100100-add-search-trigram-indexes.js";

test("trigram search migration can roll back every index it creates", async () => {
  const added = [];
  const removed = [];
  const queryInterface = {
    sequelize: {
      async transaction(callback) {
        return callback({ id: "transaction" });
      },
      async query(sql, options) {
        assert.equal(sql, "CREATE EXTENSION IF NOT EXISTS pg_trgm");
        assert.equal(options.transaction.id, "transaction");
      },
    },
    async addIndex(table, fields, options) {
      added.push({ table, fields, name: options.name, using: options.using });
    },
    async removeIndex(table, name) {
      removed.push({ table, name });
    },
  };

  await up(queryInterface);
  await down(queryInterface);

  assert.equal(added.length, 4);
  assert.ok(added.every(({ using, fields }) => using === "gin" && fields[0].operator === "gin_trgm_ops"));
  assert.deepEqual(
    removed,
    added.map(({ table, name }) => ({ table, name })),
  );
});
