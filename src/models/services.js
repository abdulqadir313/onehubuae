const { DataTypes } = require("sequelize");
const database = require("../config/db");
const { TABLE_NAME_SERVICES } = require("../config/table_names");

const ServicesModel = database.define(
  TABLE_NAME_SERVICES,
  {
    id: {
      type: DataTypes.INTEGER,
      autoIncrement: true,
      primaryKey: true,
    },
    name: {
      type: DataTypes.STRING(100),
      allowNull: false,
    },
    image: {
      type: DataTypes.STRING(255),
      allowNull: true,
    },
    is_active: {
      type: DataTypes.TINYINT(1),
      allowNull: true,
      defaultValue: 1,
    },
  },
  {
    tableName: TABLE_NAME_SERVICES,
    timestamps: true,
  }
);

module.exports = ServicesModel;
