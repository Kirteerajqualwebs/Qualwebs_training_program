import { DataTypes } from "sequelize";
import { REQUEST_STATUSES } from "./constants.js";

export function defineRequestModel(sequelize) {
  const Request = sequelize.define(
    "Request",
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      requestNumber: {
        type: DataTypes.INTEGER,
        allowNull: false,
        unique: true,
        autoIncrement: true,
      },
      title: {
        type: DataTypes.STRING(200),
        allowNull: false,
        validate: {
          notEmpty: true,
          len: [1, 200],
        },
      },
      description: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: {
          notEmpty: true,
        },
      },
      status: {
        type: DataTypes.ENUM(...Object.values(REQUEST_STATUSES)),
        allowNull: false,
        defaultValue: REQUEST_STATUSES.IN_REVIEW,
      },
      clientId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      categoryId: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      assignedAttorneyId: {
        type: DataTypes.UUID,
        allowNull: true,
      },
      preferredAttorneyId: {
        type: DataTypes.UUID,
        allowNull: true,
      },
    },
    {
      tableName: "requests",
      underscored: true,
      timestamps: true,
      indexes: [
        { fields: ["clientId", "createdAt"] },
        { fields: ["assignedAttorneyId", "status"] },
        { fields: ["createdAt", "id"] },
        { fields: ["assignedAttorneyId", "status", "createdAt", "id"] },
        { fields: ["preferredAttorneyId", "createdAt", "id"] },
        { fields: ["status", "createdAt", "id"] },
        { fields: ["categoryId", "createdAt", "id"] },
        {
          name: "requests_title_trgm_search",
          fields: [{ name: "title", operator: "gin_trgm_ops" }],
          using: "gin",
        },
        {
          name: "requests_description_trgm_search",
          fields: [{ name: "description", operator: "gin_trgm_ops" }],
          using: "gin",
        },
        { fields: ["categoryId"] },
        { fields: ["status"] },
      ],
    },
  );

  Request.associate = ({
    Category,
    RequestMessage,
    RequestStatusHistory,
    User,
  }) => {
    Request.belongsTo(User, {
      as: "client",
      foreignKey: "clientId",
      onDelete: "RESTRICT",
    });
    Request.belongsTo(Category, {
      as: "category",
      foreignKey: "categoryId",
      onDelete: "RESTRICT",
    });
    Request.belongsTo(User, {
      as: "assignedAttorney",
      foreignKey: "assignedAttorneyId",
      onDelete: "SET NULL",
    });
    Request.belongsTo(User, {
      as: "preferredAttorney",
      foreignKey: "preferredAttorneyId",
      onDelete: "SET NULL",
    });
    Request.hasMany(RequestMessage, {
      as: "messages",
      foreignKey: "requestId",
    });
    Request.hasMany(RequestStatusHistory, {
      as: "statusHistory",
      foreignKey: "requestId",
    });
  };

  return Request;
}
