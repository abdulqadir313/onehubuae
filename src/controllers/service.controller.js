const { ServicesModel } = require("../models");

const ServicesController = () => {
  
  const getAllServices = async (req, res) => {
    try {
      const services = await ServicesModel.findAll({
        attributes: [
          "id",
          "name",
          "image",
        ],
        where: {
          is_active: 1,
        },
        order: [["name", "ASC"]],
      });
      res.status(200).json({
        success: true,
        message: "Services fatched successfully.",
        data: services,
      });
    } catch (error) {
      res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };

  return {
    getAllServices
  };
};

module.exports = ServicesController;
