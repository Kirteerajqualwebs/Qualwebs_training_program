export async function up(queryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    const indexes = [
      ["requests", ["created_at", "id"], "requests_created_at_id_listing"],
      [
        "requests",
        ["assigned_attorney_id", "status", "created_at", "id"],
        "requests_assigned_status_created_at_listing",
      ],
      [
        "requests",
        ["preferred_attorney_id", "created_at", "id"],
        "requests_preferred_created_at_listing",
      ],
      ["requests", ["status", "created_at", "id"], "requests_status_created_at_listing"],
      ["requests", ["category_id", "created_at", "id"], "requests_category_created_at_listing"],
      ["users", ["role", "created_at", "id"], "users_role_created_at_listing"],
    ];

    for (const [table, fields, name] of indexes) {
      await queryInterface.addIndex(table, fields, { name, transaction });
    }
  });
}

export async function down(queryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    const indexes = [
      ["requests", "requests_created_at_id_listing"],
      ["requests", "requests_assigned_status_created_at_listing"],
      ["requests", "requests_preferred_created_at_listing"],
      ["requests", "requests_status_created_at_listing"],
      ["requests", "requests_category_created_at_listing"],
      ["users", "users_role_created_at_listing"],
    ];

    for (const [table, name] of indexes) {
      await queryInterface.removeIndex(table, name, { transaction });
    }
  });
}
