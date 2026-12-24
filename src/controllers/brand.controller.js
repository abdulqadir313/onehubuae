const { Op, where, fn, col,literal  } = require("sequelize");
//const { sequelize } = require("../models");
const {
  sequelize,
  UserModel,
  BrandProfileModel,
  UserTypeModel,
  UserStatusModel,
  WishlistModel,
  WishlistItemModel,
  InfluencerProfileModel,
  ServicesModel,
  BrandServicesModel,
} = require("../models");
const { deleteImage } = require("../handlers/uploadImage");

const BrandController = () => {
  /**
   * @description Get authenticated brand user's profile
   * @param req
   * @param res
   * @returns Brand profile with user, type and status
   */
  const getBrandProfile = async (req, res) => {
    try {
      const userId = req.user.id;

      const user = await UserModel.findByPk(userId, {
        attributes: { exclude: ["password"] },
        include: [
          {
            model: UserTypeModel,
            attributes: ["id", "type_name"],
          },
          {
            model: UserStatusModel,
            attributes: ["id", "status_name"],
          },
          {
            model: BrandProfileModel,
            required: true,
          },
          {
            model: BrandServicesModel,
            as: "brand_services",
            required: false,
            include: [
              {
                model: ServicesModel,
                as: "service",
                attributes: ["id", "name"],
              },
            ],
          },
        ],
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "Brand profile not found.",
        });
      }

      // Convert Sequelize instance to plain JSON
      const userData = user.toJSON();

      // Return only service ID and name
      userData.brand_services = (userData.brand_services || [])
        .map((item) => item.service)
        .filter(Boolean);

      return res.status(200).json({
        success: true,
        data: userData,
      });

    } catch (error) {
      console.error("getBrandProfile Error:", error);

      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };
  /**
   * @description Update brand profile (company_name, industry, website, company_size)
   * @param req
   * @param res
   * @returns Updated brand profile
   */
  const updateBrandProfile = async (req, res) => {
  try {
    const userId = req.user.id;

    const {
      company_name,
      industry,
      bio,
      company_size,
      service_ids,
    } = req.body;

    const user = await UserModel.findByPk(userId);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found.",
      });
    }

    const profile = await BrandProfileModel.findOne({
      where: { user_id: userId },
    });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Brand profile not found.",
      });
    }

    // Update brand profile details
    const updates = {};

    if (company_name != null) updates.company_name = company_name;
    if (industry != null) updates.industry = industry;
    if (company_size != null) updates.company_size = company_size;

    await profile.update(updates);

    // Update user bio
    if (bio != null) {
      await user.update({ bio });
    }

    // Update brand services
    let services = [];

    if (service_ids !== undefined) {
      if (
        !Array.isArray(service_ids) ||
        service_ids.some(
          (id) => !Number.isInteger(Number(id)) || Number(id) <= 0
        )
      ) {
        return res.status(400).json({
          success: false,
          message: "service_ids must be an array of valid service IDs.",
        });
      }

      const uniqueServiceIds = [...new Set(service_ids.map(Number))];

      // Validate service IDs
      const existingServices = await ServicesModel.findAll({
        where: {
          id: {
            [Op.in]: uniqueServiceIds,
          },
        },
        attributes: ["id", "name"],
      });

      if (existingServices.length !== uniqueServiceIds.length) {
        return res.status(400).json({
          success: false,
          message: "One or more service IDs are invalid.",
        });
      }

      // Delete existing brand services
      await BrandServicesModel.destroy({
        where: { user_id: userId },
      });

      // Insert updated brand services
      if (uniqueServiceIds.length > 0) {
        await BrandServicesModel.bulkCreate(
          uniqueServiceIds.map((serviceId) => ({
            user_id: userId,
            service_id: serviceId,
          }))
        );
      }

      services = existingServices;
    }

    // Fetch updated services
    if (service_ids === undefined) {
      const brandServices = await BrandServicesModel.findAll({
        where: { user_id: userId },
        include: [
          {
            model: ServicesModel,
            as: "service",
            attributes: ["id", "name"],
          },
        ],
      });

      services = brandServices
        .map((item) => item.service)
        .filter(Boolean);
    }

    return res.status(200).json({
      success: true,
      message: "Brand profile updated successfully.",
      data: {
        user,
        profile,
        services,
      },
    });

  } catch (error) {
    console.error("updateBrandProfile Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

  const updateBrandAccountDetails = async (req, res) => {
    try {
      const userId = req.user.id;

      const { country, city, phone } = req.body;
      const profile = await BrandProfileModel.findOne({
        where: { user_id: userId },
      });

      if (!profile) {
        return res.status(404).json({
          success: false,
          message: "Brand profile not found.",
        });
      }

      let updatedUser = null;
      if ( country!= null) {
        const user = await UserModel.findByPk(userId, {
          attributes: { exclude: ["password"] },
        });

        if (user) {
          await user.update({ country, city, phone});
          updatedUser = user;
        }
      }

      //await profile.update(updates);
      return res.status(200).json({
        success: true,
        message: "Brand account details updated.",
        user: updatedUser,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };


  const updateBrandSocialProfile = async (req, res) => {
    try {
      const userId = req.user.id;

      const { website, instagram, youtube, tiktok } = req.body;
      const profile = await BrandProfileModel.findOne({
        where: { user_id: userId },
      });

      if (!profile) {
        return res.status(404).json({
          success: false,
          message: "Brand profile not found.",
        });
      }

      const updates = {};
      if (tiktok != null) updates.tiktok = tiktok;
      if (youtube != null) updates.youtube = youtube;
      if (instagram != null) updates.instagram = instagram;
      if (website != null) updates.website = website;

      await profile.update(updates);
      return res.status(200).json({
        success: true,
        message: "Brand social profile details updated.",
        brandProfile: profile,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };

  /**
   * @description Update brand cover image (deletes old image from Cloudinary if present)
   * @param req
   * @param res
   * @returns Updated cover image URL
   */
  
  const updateBrandProfileImages = async (req, res) => {
  try {
    const userId = req.user.id;

    const coverImage = req.files?.cover_image?.[0];
    const profilePic = req.files?.profile_pic?.[0];

    if (!coverImage && !profilePic) {
      return res.status(400).json({
        success: false,
        message: "No image file uploaded.",
      });
    }

    const profile = await BrandProfileModel.findOne({
      where: { user_id: userId },
    });

    if (!profile) {
      return res.status(404).json({
        success: false,
        message: "Brand profile not found.",
      });
    }

    const user = await UserModel.findByPk(userId);

    // Update cover image
    if (coverImage?.path) {
      if (profile.cover_image) {
        await deleteImage(profile.cover_image);
      }
      await profile.update({ cover_image: coverImage.path });
    }

    // Update profile pic
    if (profilePic?.path && user) {
      if (user.profile_pic) {
        await deleteImage(user.profile_pic);
      }
      await user.update({ profile_pic: profilePic.path });
    }

    return res.status(200).json({
      success: true,
      message: "Images updated successfully.",
      data: {
        cover_image: coverImage?.path || profile.cover_image,
        profile_pic: profilePic?.path || user?.profile_pic,
      },
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};
  

const getBrandsListing = async (req, res) => {
  try {
    const {
      page = 1,
      limit = 20,
      search = ""
    } = req.body;

    const offset = (page - 1) * limit;
    const whereCondition = {
      user_type_id: 2 // brand user type id (change if different)
    };

    if (search) {
          whereCondition[Op.or] = [
            { name: { [Op.like]: `%${search}%` } },
            { bio: { [Op.like]: `%${search}%` } },
            { email: { [Op.like]: `%${search}%` } },
            { phone: { [Op.like]: `%${search}%` } },
          ];
        }

    const { count, rows } = await UserModel.findAndCountAll({
      where: whereCondition,
      attributes: {
        exclude: ["password"]
      },
      include: [
        {
          model: UserTypeModel,
          attributes: ["id","type_name"]
        },
        {
          model: UserStatusModel,
          attributes: ["id","status_name"]
        },
        {
          model: BrandProfileModel,
          required: true
        }
      ],
      order: [["id","DESC"]],
      limit: parseInt(limit),
      offset: parseInt(offset)
    });

    return res.status(200).json({
      success: true,
      total_records: count,
      current_page: parseInt(page),
      total_pages: Math.ceil(count / limit),
      data: rows
    });

  } catch(error){
    return res.status(500).json({
      success:false,
      message:error.message
    });
  }
};

  return {
    getBrandProfile,
    updateBrandProfile,
    updateBrandSocialProfile,
    updateBrandProfileImages,
    updateBrandAccountDetails,
    getBrandsListing,
  }
};

module.exports = BrandController;
