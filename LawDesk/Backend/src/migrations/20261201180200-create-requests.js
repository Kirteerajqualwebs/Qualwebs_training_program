import { DataTypes } from "sequelize";
import { REQUEST_STATUSES } from "../models/constants.js";

export async function up(queryInterface, Sequelize) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.createTable(
      "requests",
      {
        id: {
          type: DataTypes.UUID,
          allowNull: false,
          primaryKey: true,
        },
        request_number: {
          type: DataTypes.INTEGER,
          allowNull: false,
          autoIncrement: true,
          unique: true,
        },
        title: {
          type: DataTypes.STRING(200),
          allowNull: false,
        },
        description: {
          type: DataTypes.TEXT,
          allowNull: false,
        },
        status: {
          type: DataTypes.ENUM(...Object.values(REQUEST_STATUSES)),
          allowNull: false,
          defaultValue: REQUEST_STATUSES.IN_REVIEW,
        },
        client_id: {
          type: DataTypes.UUID,
          allowNull: false,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        category_id: {
          type: DataTypes.UUID,
          allowNull: true,
          references: { model: "categories", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "RESTRICT",
        },
        assigned_attorney_id: {
          type: DataTypes.UUID,
          allowNull: true,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "SET NULL",
        },
        preferred_attorney_id: {
          type: DataTypes.UUID,
          allowNull: true,
          references: { model: "users", key: "id" },
          onUpdate: "CASCADE",
          onDelete: "SET NULL",
        },
        created_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        },
        updated_at: {
          type: DataTypes.DATE,
          allowNull: false,
          defaultValue: Sequelize.literal("CURRENT_TIMESTAMP"),
        },
      },
      { transaction },
    );

    await queryInterface.addIndex("requests", ["client_id", "created_at"], {
      name: "requests_client_id_created_at",
      transaction,
    });
    await queryInterface.addIndex("requests", ["assigned_attorney_id", "status"], {
      name: "requests_assigned_attorney_id_status",
      transaction,
    });
    await queryInterface.addIndex("requests", ["category_id"], {
      name: "requests_category_id",
      transaction,
    });
    await queryInterface.addIndex("requests", ["status"], {
      name: "requests_status",
      transaction,
    });
  });
}

export async function down(queryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    await queryInterface.dropTable("requests", { transaction });
    await queryInterface.dropEnum("enum_requests_status", { transaction });
  });
}
