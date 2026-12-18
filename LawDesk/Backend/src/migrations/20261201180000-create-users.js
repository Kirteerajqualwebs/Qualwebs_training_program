import { DataTypes } from "sequelize";
import { USER_ROLES } from "../models/constants.js";

const legacyUsersMigration = "20261201073004-create-user.cjs";

async function hasLegacyUsersMigration(queryInterface, transaction) {
  
  const [migrations] = await queryInterface.sequelize.query(
    'SELECT 1 FROM "SequelizeMeta" WHERE name = :name LIMIT 1',
    {
      replacements: { name: legacyUsersMigration },
      transaction,
    },
  );

  return migrations.length > 0;
}

export async function up(queryInterface, Sequelize) {
  await queryInterface.sequelize.transaction(async (transaction) => {


    const tables = await queryInterface.showAllTables({ transaction });

    const usersTableExists = tables.some(
      (table) => (typeof table === "string" ? table : table.tableName) === "users",
    );


    if (usersTableExists) {
      if (!(await hasLegacyUsersMigration(queryInterface, transaction))) {
        throw new Error(
          'The "users" table already exists without the recognized legacy migration; refusing to adopt it.',
        );
      }

      const columns = await queryInterface.describeTable("users", { transaction });
      const requiredColumns = [
        "id",
        "name",
        "email",
        "password_hash",
        "role",
        "is_active",
        "practice_area",
        "phone",
        "company",
        "created_at",
        "updated_at",
      ];

      // it will return the key which are missing in the user table if the table is exits already
      const missingColumns = requiredColumns.filter(
        (column) => !Object.hasOwn(columns, column),
      );

      if (missingColumns.length > 0) {
        throw new Error(
          `The existing "users" table is missing required columns: ${missingColumns.join(", ")}.`,
        );
      }

      return;
    }

    await queryInterface.createTable(
      "users",
      {
        id: {
          type: DataTypes.UUID,
          allowNull: false,
          primaryKey: true,
        },
        name: {
          type: DataTypes.STRING(120),
          allowNull: false,
        },
        email: {
          type: DataTypes.STRING(254),
          allowNull: false,
          unique: true,
        },
        password_hash: {
          type: DataTypes.STRING(255),
          allowNull: false,
        },
        role: {
          type: DataTypes.ENUM(...Object.values(USER_ROLES)),
          allowNull: false,
        },
        is_active: {
          type: DataTypes.BOOLEAN,
          allowNull: false,
          defaultValue: true,
        },
        practice_area: {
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

    await queryInterface.addIndex("users", ["role", "is_active"], {
      name: "users_role_is_active",
      transaction,
    });

    await queryInterface.addIndex("users", ["role"], {
      name: "users_one_admin_only",
      unique: true,
      where: { role: USER_ROLES.ADMIN },
      transaction,
    });
  });
}

export async function down(queryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    if (await hasLegacyUsersMigration(queryInterface, transaction)) {
      return;
    }

    await queryInterface.dropTable("users", { transaction });
    await queryInterface.dropEnum("enum_users_role", { transaction });
  });
}
