import { sequelize } from "../config/database.js";
import { defineCategoryModel } from "./category.model.js";
import { defineRequestModel } from "./request.model.js";
import { defineRequestMessageModel } from "./request-message.model.js";
import { defineRequestStatusHistoryModel } from "./request-status-history.model.js";
import { defineUserModel } from "./user.model.js";

const User = defineUserModel(sequelize);
const Category = defineCategoryModel(sequelize);
const Request = defineRequestModel(sequelize);
const RequestMessage = defineRequestMessageModel(sequelize);
const RequestStatusHistory = defineRequestStatusHistoryModel(sequelize);
const models = {
  User,
  Category,
  Request,
  RequestMessage,
  RequestStatusHistory,
};

Object.values(models).forEach((model) => {
  if (typeof model.associate === "function") {
    model.associate(models);
  }
});

export { sequelize, User, Category, Request, RequestMessage, RequestStatusHistory };
export default models;
