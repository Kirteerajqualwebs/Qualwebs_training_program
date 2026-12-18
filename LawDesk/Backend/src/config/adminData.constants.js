import "dotenv/config";

export const adminData = Object.freeze({
  name: process.env.ADMIN_NAME?.trim() ?? "",
  email: process.env.ADMIN_EMAIL?.trim().toLowerCase() ?? "",
  password: process.env.ADMIN_PASSWORD ?? "",
});
