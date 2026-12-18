import { DataTypes } from "sequelize";
import { USER_ROLES } from "./constants.js";

export function defineUserModel(sequelize) {
  const User = sequelize.define(
    "User",
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      name: {
        type: DataTypes.STRING(120),
        allowNull: false,
        validate: {
          notEmpty: true,
          len: [1, 120],
        },
      },
      email: {
        type: DataTypes.STRING(254),
        allowNull: false,
        unique: true,
        validate: {
          isEmail: true,
          len: [3, 254],
        },
      },
      passwordHash: {
        type: DataTypes.STRING(255),
        allowNull: false,
      },
      role: {
        type: DataTypes.ENUM(...Object.values(USER_ROLES)),
        allowNull: false,
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
      practiceArea: {
        type: DataTypes.STRING(120),
        allowNull: true,
      },
      phone: {
        type: DataTypes.STRING(32),
        allowNull: true,
      },
      company: {
        type: DataTypes.STRING(160),
        allowNull: true,
      },
    },
    {
      tableName: "users",
      underscored: true,
      timestamps: true,
      defaultScope: {
        attributes: { exclude: ["passwordHash"] },
      },
      hooks: {
        beforeValidate(user) {
          if (typeof user.email === "string") {
            user.email = user.email.trim().toLowerCase();
          }
        },
      },
      indexes: [
        { fields: ["role", "isActive"] },
        { fields: ["role", "createdAt", "id"] },
        {
          name: "users_name_trgm_search",
          fields: [{ name: "name", operator: "gin_trgm_ops" }],
          using: "gin",
        },
        {
          name: "users_email_trgm_search",
          fields: [{ name: "email", operator: "gin_trgm_ops" }],
          using: "gin",
        },
        {
          name: "users_one_admin_only",
          unique: true,
          fields: ["role"],
          where: { role: USER_ROLES.ADMIN },
        },
      ],
    },
  );

  User.associate = ({ Request, RequestMessage, RequestStatusHistory }) => {
    User.hasMany(Request, {
      as: "clientRequests",
      foreignKey: "clientId",
    });
    User.hasMany(Request, {
      as: "assignedRequests",
      foreignKey: "assignedAttorneyId",
    });
    User.hasMany(Request, {
      as: "preferredRequests",
      foreignKey: "preferredAttorneyId",
    });
    User.hasMany(RequestMessage, {
      as: "sentMessages",
      foreignKey: "senderId",
    });
    User.hasMany(RequestStatusHistory, {
      as: "statusChanges",
      foreignKey: "changedByUserId",
    });
  };

  return User;
}
