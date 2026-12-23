const { DataTypes } = require("sequelize");
const database = require("../config/db");
const { TABLE_NAME_BRAND_SERVICES } = require("../config/table_names");

const BrandServicesModel = database.define(
  TABLE_NAME_BRAND_SERVICES,
  {
    id: {
      type: DataTypes.BIGINT,
      autoIncrement: true,
      primaryKey: true,
    },
    user_id: {
      type: DataTypes.BIGINT,
      allowNull: true,
    },
    service_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    tableName: TABLE_NAME_BRAND_SERVICES,
    timestamps: true,
  }
);

module.exports = BrandServicesModel;
