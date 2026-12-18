import { DataTypes } from "sequelize";
import { REQUEST_STATUSES } from "./constants.js";

export function defineRequestStatusHistoryModel(sequelize) {
  const RequestStatusHistory = sequelize.define(
    "RequestStatusHistory",
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      requestId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      changedByUserId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      previousStatus: {
        type: DataTypes.ENUM(...Object.values(REQUEST_STATUSES)),
        allowNull: true,
      },
      newStatus: {
        type: DataTypes.ENUM(...Object.values(REQUEST_STATUSES)),
        allowNull: false,
      },
      message: {
        type: DataTypes.TEXT,
        allowNull: true,
        validate: {
          notEmpty(value) {
            if (value !== null && value.trim().length === 0) {
              throw new Error("Status history messages cannot be empty.");
            }
          },
        },
      },
    },
    {
      tableName: "request_status_history",
      underscored: true,
      timestamps: true,
      updatedAt: false,
      indexes: [{ fields: ["requestId", "createdAt"] }],
    },
  );

  RequestStatusHistory.associate = ({ Request, User }) => {
    RequestStatusHistory.belongsTo(Request, {
      as: "request",
      foreignKey: "requestId",
      onDelete: "RESTRICT",
    });
    RequestStatusHistory.belongsTo(User, {
      as: "changedBy",
      foreignKey: "changedByUserId",
      onDelete: "RESTRICT",
    });
  };

  return RequestStatusHistory;
}
