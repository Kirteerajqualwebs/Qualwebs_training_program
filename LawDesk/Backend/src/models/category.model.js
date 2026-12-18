import { DataTypes } from "sequelize";

export function defineCategoryModel(sequelize) {

  const Category = sequelize.define(
    "Category",
    {
      id: {
        type: DataTypes.UUID,
        defaultValue: DataTypes.UUIDV4,
        primaryKey: true,
      },
      name: {
        type: DataTypes.STRING(80),
        allowNull: false,
        unique: true,
        validate: {
          notEmpty: true,
          len: [1, 80],
        },
      },
      isActive: {
        type: DataTypes.BOOLEAN,
        allowNull: false,
        defaultValue: true,
      },
    },
    {
      tableName: "categories",
      underscored: true,
      timestamps: true,
    },
  );


  
  Category.associate = ({ Request }) => {
    Category.hasMany(Request, {
      as: "requests",
      foreignKey: "categoryId",
    });
  };

  return Category;
}
