import { randomUUID } from "node:crypto";
import { REQUEST_CATEGORIES } from "../models/constants.js";

export async function up(queryInterface) {
  await queryInterface.sequelize.transaction(async (transaction) => {
    // execute the query and check if the categories are already exist if they are exist then there is the no need to add more categories
    const [existingCategories] = await queryInterface.sequelize.query(
      "SELECT name FROM categories WHERE name IN (:names)",
      {
        replacements: { names: REQUEST_CATEGORIES },
        transaction,
      },
    );

    // filters the existing categories which are already present inside the categories table and store it in the array
    const existingNames = new Set(
      existingCategories.map((category) => category.name),
    );

    // find which categories are not store in the categories table  and store them in the database
    const missingCategories = REQUEST_CATEGORIES.filter(
      (name) => !existingNames.has(name),
    );

    // if all the categories are already present inside the categories table in do not do nothing just return
    if (missingCategories.length === 0) return;

    // insert the categories which are not present inside the categories table
    const now = new Date();
    await queryInterface.bulkInsert(
      "categories",
      missingCategories.map((name) => ({
        id: randomUUID(),
        name,
        is_active: true,
        created_at: now,
        updated_at: now,
      })),
      { transaction },
    );
  });
}

// we will not be use reverse seeder for categories because the categories are already refer to the other request that is why we will not delete the categories
export async function down() {
  throw new Error(
    "Request category seeding is not automatically reversible because requests may reference these categories.",
  );
}
