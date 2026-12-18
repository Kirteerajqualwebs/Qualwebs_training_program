import { randomUUID } from "node:crypto";
import { adminData } from "../config/adminData.constants.js";
import { hashPassword } from "../auth/password.js";
import { USER_ROLES } from "../models/constants.js";

const emailPattern =
  new RegExp(process.env.EMAIL_PATTERN) || /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function validateAdminData() {
  const passwordLength = Buffer.byteLength(adminData.password, "utf8");

  if (
    adminData.name.length < 1 ||
    adminData.name.length > 120 ||
    !emailPattern.test(adminData.email) ||
    adminData.email.length > 254 ||
    passwordLength < 8 ||
    passwordLength > 72
  ) {
    throw new Error(
      "Set valid ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD values in the local environment.",
    );
  }
}

export async function up(queryInterface) {
  validateAdminData();

  await queryInterface.sequelize.transaction(async (transaction) => {

    
    const [existingAccounts] = await queryInterface.sequelize.query(
      "SELECT email, role FROM users WHERE role = :adminRole OR email = :email",
      {
        replacements: {
          adminRole: USER_ROLES.ADMIN,
          email: adminData.email,
        },
        transaction,
      },
    );


    const existingAdmin = existingAccounts.find(
      (account) => account.role === USER_ROLES.ADMIN,
    );



    if (existingAdmin) {
      if (existingAdmin.email === adminData.email) return;
      throw new Error(
        "An Admin account already exists; refusing to create another.",
      );
    }

    if (existingAccounts.some((account) => account.email === adminData.email)) {
      throw new Error(
        "The configured Admin email already belongs to another role.",
      );
    }

    const passwordHash = await hashPassword(adminData.password);

    await queryInterface.bulkInsert(
      "users",
      [
        {
          id: randomUUID(),
          name: adminData.name,
          email: adminData.email,
          password_hash: passwordHash,
          role: USER_ROLES.ADMIN,
          is_active: true,
          practice_area: null,
          phone: null,
          company: null,
          created_at: new Date(),
          updated_at: new Date(),
        },
      ],
      { transaction },
    );
  });
}

export async function down() {
  throw new Error(
    "Admin seeding is not automatically reversible. Remove the Admin through an explicit database operation.",
  );
}
