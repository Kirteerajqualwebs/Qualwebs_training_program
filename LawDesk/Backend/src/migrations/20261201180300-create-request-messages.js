import { DataTypes } from "sequelize";

export async function up(queryInterface, Sequelize) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.createTable(
      "request_messages",
      {
        id: {
          type: DataTypes.UUID,
          allowNull: false,
          primaryKey: true,
        },
        request_id: {
          type: DataTypes.UUID,
          allowNull: false,
          references: { model: "requests", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        sender_id: {
          type: DataTypes.UUID,
          allowNull: false,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        message: {
          type: DataTypes.TEXT,
          allowNull: false,
        },
        created_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        },
      },
      { transaction },
    );

    await queryInterface.addIndex("request_messages", ["request_id", "created_at"], {
      name: "request_messages_request_id_created_at",
      transaction,
    });
  });
}

export async function down(queryInterface) {
  await queryInterface.dropTable("request_messages");
}
