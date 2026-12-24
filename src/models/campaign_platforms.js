const { DataTypes } = require("sequelize");
const database = require("../config/db");
const { TABLE_NAME_CAMPAIGN_PLATFORMS } = require("../config/table_names");

const CampaignPlatformsModel = database.define(
  TABLE_NAME_CAMPAIGN_PLATFORMS,
  {
    id: {
      type: DataTypes.BIGINT,
      autoIncrement: true,
      primaryKey: true,
    },
    campaign_id: {
      type: DataTypes.BIGINT,
      allowNull: true,
    },
    platform_id: {
      type: DataTypes.INTEGER,
      allowNull: true,
    },
  },
  {
    tableName: TABLE_NAME_CAMPAIGN_PLATFORMS,
    timestamps: true,
  }
);

module.exports = CampaignPlatformsModel;
