import { DataTypes } from "sequelize";

export function defineRequestMessageModel(sequelize) {
  const RequestMessage = sequelize.define(
    "RequestMessage",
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
      senderId: {
        type: DataTypes.UUID,
        allowNull: false,
      },
      message: {
        type: DataTypes.TEXT,
        allowNull: false,
        validate: {
          notEmpty: true,
        },
      },
    },
    {
      tableName: "request_messages",
      underscored: true,
      timestamps: true,
      updatedAt: false,
      indexes: [{ fields: ["requestId", "createdAt"] }],
    },
  );

  RequestMessage.associate = ({ Request, User }) => {
    RequestMessage.belongsTo(Request, {
      as: "request",
      foreignKey: "requestId",
      onDelete: "RESTRICT",
    });
    RequestMessage.belongsTo(User, {
      as: "sender",
      foreignKey: "senderId",
      onDelete: "RESTRICT",
    });
  };

  return RequestMessage;
}
