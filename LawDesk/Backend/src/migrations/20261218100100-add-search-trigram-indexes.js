export async function up(queryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.sequelize.query("CREATE EXTENSION IF NOT EXISTS pg_trgm", {
      transaction,
    });

    const indexes = [
      ["requests", "title", "requests_title_trgm_search"],
      ["requests", "description", "requests_description_trgm_search"],
      ["users", "name", "users_name_trgm_search"],
      ["users", "email", "users_email_trgm_search"],
    ];

    for (const [table, field, name] of indexes) {
      await queryInterface.addIndex(table, [{ name: field, operator: "gin_trgm_ops" }], {
        name,
        using: "gin",
        transaction,
      });
    }
  });
}

export async function down(queryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    const indexes = [
      ["requests", "requests_title_trgm_search"],
      ["requests", "requests_description_trgm_search"],
      ["users", "users_name_trgm_search"],
      ["users", "users_email_trgm_search"],
    ];

    for (const [table, name] of indexes) {
      await queryInterface.removeIndex(table, name, { transaction });
    }
  });
}
