import { DataTypes } from "sequelize";
import { REQUEST_STATUSES } from "../models/constants.js";

export async function up(queryInterface, Sequelize) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.createTable(
      "request_status_history",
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
        changed_by_user_id: {
          type: DataTypes.UUID,
          allowNull: false,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        previous_status: {
          type: DataTypes.ENUM(...Object.values(REQUEST_STATUSES)),
          allowNull: true,
        },
        new_status: {
          type: DataTypes.ENUM(...Object.values(REQUEST_STATUSES)),
          allowNull: false,
        },
        message: {
          type: DataTypes.TEXT,
          allowNull: true,
        },
        created_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        },
      },
      { transaction },
    );

    await queryInterface.addIndex(
      "request_status_history",
      ["request_id", "created_at"],
      {
        name: "request_status_history_request_id_created_at",
        transaction,
      },
    );
  });
}

export async function down(queryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.dropTable("request_status_history", { transaction });
    await queryInterface.dropEnum("enum_request_status_history_new_status", {
      transaction,
    });
    await queryInterface.dropEnum("enum_request_status_history_previous_status", {
      transaction,
    });
  });
}
