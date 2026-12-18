import test from "node:test";
import assert from "node:assert/strict";
import { down, up } from "../migrations/20261218100000-add-listing-indexes.js";

test("listing-index migration can roll back every index it creates", async () => {
  const added = [];
  const removed = [];
  const queryInterface = {
    sequelize: {
      async transaction(callback) {
        return callback({ id: "transaction" });
      },
    },
    async addIndex(table, fields, options) {
      assert.equal(options.transaction.id, "transaction");
      added.push({ table, fields, name: options.name });
    },
    async removeIndex(table, name, options) {
      assert.equal(options.transaction.id, "transaction");
      removed.push({ table, name });
    },
  };

  await up(queryInterface);
  await down(queryInterface);

  assert.equal(added.length, 6);
  assert.deepEqual(
    removed,
    added.map(({ table, name }) => ({ table, name })),
  );
});
