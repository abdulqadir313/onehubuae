require("dotenv").config();
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const { Op } = require("sequelize");
const {
  UserModel,
  BrandProfileModel,
  InfluencerProfileModel,
  UserTypeModel,
  UserStatusModel,
  ServicesModel,
  BrandServicesModel,
} = require("../models");
const database = require("../config/db");
const { createToken } = require("../config/jwtVerify");
const { deleteImage } = require("../handlers/uploadImage");

const SALT_ROUNDS = 10;

const UserController = () => {
  /**
   * @description Register a new user (brand or influencer)
   * @param req
   * @param res
   * @returns Created user with token
   */

  const slugify = (text) => {
    return text
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9\s-]/g, "") // remove special chars
      .replace(/\s+/g, "-")         // spaces → hyphen
      .replace(/-+/g, "-");         // remove multiple hyphens
  };

  const registerUser = async (req, res) => {
    try {
      const {
        name,
        email,
        password,
        phone,
        country,
        city,
        user_type_id,
        company_name,
        industry,
        website,
        display_name,
        bio,
        price_start,
        terms_accepted, 
        promotional_updates_consent,
        primary_platform_id,
        accepts_barter,
        service_ids,
      } = req.body;

      if (!name || !email || !password || !user_type_id) {
        return res.status(400).json({
          success: false,
          message: "Name, email, password and user_type_id are required.",
        });
      }


      const existing = await UserModel.findOne({ where: { email } });
      if (existing) {
        return res.status(400).json({
          success: false,
          message: "Email already registered.",
        });
      }

      const hashedPassword = await bcrypt.hash(password, SALT_ROUNDS);
      const t = await database.transaction();
      const baseName = name;
      let slug = slugify(baseName);

      // ensure unique slug
      let count = 1;
      let uniqueSlug = slug;

      while (true) {
        const existingSlug = await UserModel.findOne({
          where: { slug: uniqueSlug },
          transaction: t,
        });

        if (!existingSlug) break;

        uniqueSlug = `${slug}-${count++}`;
      }
      try {
        const user = await UserModel.create(
          {
            name,
            email,
            password: hashedPassword,
            phone: phone || null,
            country: country || null,
            city: city || null,
            user_type_id,
            status_id: 1,
            is_verified: 0,
            terms_accepted: terms_accepted, 
            promotional_updates_consent: promotional_updates_consent,
            primary_platform_id: primary_platform_id,
            accepts_barter: accepts_barter,
            is_active: 1,
            bio: bio || null,
            slug: uniqueSlug,
          },
          { transaction: t }
        );

        if (user_type_id === 2) {
            await BrandProfileModel.create(
              {
                user_id: user.id,
                company_name: company_name || null,
                industry: industry || null,
                website: website || null,
              },
              { transaction: t }
            );

            if (Array.isArray(service_ids) && service_ids.length > 0) {
              const servicesData = service_ids.map((id) => ({
                user_id: user.id,
                service_id: id,
              }));
//console.log(servicesData);
              const result = await BrandServicesModel.bulkCreate(
                servicesData,
                { transaction: t }
              );
              console.log("Services inserted:", result.length);
            }
            
          } else {
          await InfluencerProfileModel.create(
            {
              user_id: user.id,
              display_name: display_name || null,
              price_start: price_start != null ? price_start : null,
            },
            { transaction: t }
          );
        }

        await t.commit();
        const token = createToken(user);
        const { password: _, ...userData } = user.toJSON();
        if (user_type_id === 3) {
        const loginURL = `${process.env.FRONTEND_URL}/`;
    await sendEmail({
      to: user.email,
      subject: "Welcome to OneHub – Your Influencer Journey Starts Here 🚀",
      html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
</head>
<body style="margin:0; padding:0; background:#f5f5f5; font-family:-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:30px 15px;">
    <tr>
      <td align="center">
        <table width="520" cellpadding="0" cellspacing="0" style="background:#ffffff; border-radius:12px; overflow:hidden; box-shadow:0 6px 25px rgba(0,0,0,0.08);">

          <!-- Header -->
          <tr>
            <td style="background:#c9a227; padding:35px 30px; text-align:center; color:#ffffff;">
              <img src="https://onehub.ae/wp-content/uploads/2023/10/One-Hub-Logo.webp" width="70" style="margin-bottom:15px;" alt="OneHub Logo" />
              <h2 style="margin:0; font-size:22px; font-weight:600;">
                Welcome to OneHub!
              </h2>
              <p style="margin-top:10px; font-size:14px; line-height:1.6;">
                Your influencer account has been successfully created.
              </p>
            </td>
          </tr>

          <!-- Content -->
          <tr>
            <td style="padding:30px; color:#333;">

              <p style="font-size:15px; margin:0 0 15px;">
                Hi <strong>${user.name}</strong>,
              </p>

              <p style="font-size:14px; line-height:1.7; margin-bottom:15px;">
                Thank you for joining <strong>OneHub</strong>, the influencer marketing platform connecting creators with leading brands across the UAE and GCC.
              </p>

              <p style="font-size:14px; line-height:1.7; margin-bottom:20px;">
                <strong>Your account has been successfully registered!</strong>
              </p>

              <p style="font-size:14px; line-height:1.7; margin-bottom:20px;">
                To increase your visibility and campaign matching opportunities, we recommend completing your profile and connecting your social media accounts.
              </p>

              <!-- Login Details -->
              <div style="background:#fffaf0; border:1px solid #eadba9; border-radius:8px; padding:20px; margin-bottom:25px;">

                <p style="margin:0 0 15px; font-size:16px; font-weight:600; color:#333;">
                  Login Details
                </p>

                <p style="font-size:14px; line-height:1.7; margin:0 0 10px;">
                  <strong>Email:</strong> Your registered email address.
                </p>

                <p style="font-size:14px; line-height:1.7; margin:0 0 10px;">
                  <strong>Password:</strong> If you created your account yourself, use the password you selected during registration.
                </p>

                <p style="font-size:14px; line-height:1.7; margin:0;">
                  If your account was created by our team, your registered email address will be your default password.
                </p>

              </div>

              <p style="font-size:14px; line-height:1.7; margin-bottom:20px; color:#555;">
                You can change your password anytime by going to the Profile section in your account settings and selecting the <strong>Change Password</strong> option.
              </p>

              <!-- Login Button -->
              <div style="text-align:center; margin:30px 0;">
                <a href="${loginURL}"
                   style="background:#c9a227; color:#ffffff; padding:13px 30px; border-radius:8px; text-decoration:none; font-size:14px; font-weight:600; display:inline-block;">
                  Login to Your Account
                </a>
              </div>

              <!-- Next Steps -->
              <div style="background:#f8f8f8; border-radius:8px; padding:18px; margin-bottom:20px;">

                <p style="margin:0 0 12px; font-size:15px; font-weight:600; color:#333;">
                  Next Steps:
                </p>

                <ul style="padding-left:18px; margin:0; font-size:14px; line-height:1.9; color:#555;">
                  <li>Complete your influencer profile.</li>
                  <li>Add your social media accounts.</li>
                  <li>Upload your profile image and portfolio.</li>
                  <li>Update your audience demographics and content categories.</li>
                  <li>Start receiving campaign invitations from brands.</li>
                </ul>

              </div>

              <p style="font-size:14px; line-height:1.7; color:#555;">
                Our team reviews profiles regularly to help brands discover the right creators for their campaigns.
              </p>

              <p style="font-size:14px; line-height:1.7; color:#555;">
                If you have any questions or need assistance, feel free to contact our support team.
              </p>

              <p style="font-size:14px; line-height:1.7; margin-top:25px;">
                Best Regards,<br/>
                <strong>OneHub Team</strong>
              </p>

            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background:#fafafa; text-align:center; padding:20px; font-size:12px; color:#888;">

              © 2026 OneHub. All rights reserved.
              <br/><br/>

              <a href="https://www.facebook.com/people/Onehub/100064185243040/" target="_blank" style="text-decoration:none;">
                <img src="https://cdn-icons-png.flaticon.com/512/733/733547.png" width="18" alt="Facebook" />
              </a>

              <a href="https://www.instagram.com/onehubuae/" target="_blank" style="margin:0 5px; text-decoration:none;">
                <img src="https://cdn-icons-png.flaticon.com/512/2111/2111463.png" width="18" alt="Instagram" />
              </a>

              <a href="https://www.linkedin.com/company/onehub-ae/" target="_blank" style="margin:0 5px; text-decoration:none;">
                <img src="https://cdn-icons-png.flaticon.com/512/174/174857.png" width="18" alt="LinkedIn" />
              </a>

              <a href="https://www.tiktok.com/@onehub.ae" target="_blank" style="margin:0 5px; text-decoration:none;">
                <img src="https://cdn-icons-png.flaticon.com/512/3046/3046121.png" width="18" alt="TikTok" />
              </a>

              <a href="https://www.snapchat.com/add/onehub.ae" target="_blank" style="margin:0 5px; text-decoration:none;">
                <img src="https://cdn-icons-png.flaticon.com/512/3670/3670147.png" width="18" alt="Snapchat" />
              </a>

              <a href="https://in.pinterest.com/onehubinfluencers/" target="_blank" style="margin:0 5px; text-decoration:none;">
                <img src="https://cdn-icons-png.flaticon.com/512/145/145808.png" width="18" alt="Pinterest" />
              </a>

              <a href="https://x.com/Onehub_ae" target="_blank" style="margin:0 5px; text-decoration:none;">
                <img src="https://cdn-icons-png.flaticon.com/512/5969/5969020.png" width="18" alt="X" />
              </a>

              <a href="https://www.youtube.com/@OnehubUAE" target="_blank" style="margin:0 5px; text-decoration:none;">
                <img src="https://cdn-icons-png.flaticon.com/512/1384/1384060.png" width="18" alt="YouTube" />
              </a>

            </td>
          </tr>

        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
    }).catch(err => console.log("Email error:", err));
  }
        return res.status(201).json({
          success: true,
          message: "Registration successful.",
          token,
          data: userData,
        });
      } catch (err) {
        await t.rollback();
        throw err;
      }
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };

  const checkEmailExists = async (req, res) => {
    try {
      const { email } = req.body;

      if (!email) {
        return res.status(400).json({
          success: false,
          message: "Email is required.",
        });
      }

      const existingUser = await UserModel.findOne({
        where: {
          email: email.trim().toLowerCase(),
        },
        attributes: ["id"],
      });

      return res.status(200).json({
        success: true,
        email_exists: !!existingUser,
        available: !existingUser,
        message: existingUser
          ? "Email address is already registered."
          : "Email address is available.",
      });

    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };

  /**
   * @description Authenticate user and return token
   * @param req
   * @param res
   * @returns Token and user data
   */
  const loginUser = async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: "Email and password are required.",
        });
      }

      const user = await UserModel.findOne({
        where: { email, is_active: 1 },
        include: [
          { model: UserTypeModel, attributes: ["id", "type_name"] },
          { model: UserStatusModel, attributes: ["id", "status_name"] },
          { model: BrandProfileModel, required: false },
          { model: InfluencerProfileModel, required: false },
        ],
      });

      if (!user) {
        return res.status(401).json({
          success: false,
          message: "Invalid email or password.",
        });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: "Invalid email or password.",
        });
      }

      const token = createToken(user);
      const { password: _, ...userData } = user.toJSON();
      return res.status(200).json({
        success: true,
        message: "Login successful.",
        token,
        data: userData,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };

  const loginAdminUser = async (req, res) => {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: "Email and password are required.",
        });
      }

      const user = await UserModel.findOne({
        where: { email, user_type_id: {[Op.notIn]: [2, 3]}, is_active: 1 },
        include: [
          { model: UserTypeModel, attributes: ["id", "type_name"] },
          { model: UserStatusModel, attributes: ["id", "status_name"] },
          { model: BrandProfileModel, required: false },
          { model: InfluencerProfileModel, required: false },
        ],
      });

      if (!user) {
        return res.status(401).json({
          success: false,
          message: "Invalid email or password.",
        });
      }

      const isMatch = await bcrypt.compare(password, user.password);
      if (!isMatch) {
        return res.status(401).json({
          success: false,
          message: "Invalid email or password.",
        });
      }

      const token = createToken(user);
      const { password: _, ...userData } = user.toJSON();
      return res.status(200).json({
        success: true,
        message: "Login successful.",
        token,
        data: userData,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };

  /**
   * @description Log out the current user
   * @param req
   * @param res
   * @returns Success message
   */
  const logoutUser = async (req, res) => {
    return res.status(200).json({
      success: true,
      message: "Logout successful.",
    });
  };

  /**
   * @description Get authenticated user's profile
   * @param req
   * @param res
   * @returns User profile with type and status
   */
  const getMyProfile = async (req, res) => {
    try {
      const userId = req.user.id;
      const user = await UserModel.findByPk(userId, {
        attributes: { exclude: ["password"] },
        include: [
          { model: UserTypeModel, attributes: ["id", "type_name"] },
          { model: UserStatusModel, attributes: ["id", "status_name"] },
          { model: BrandProfileModel, required: false },
          { model: InfluencerProfileModel, required: false },
        ],
      });

      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found.",
        });
      }

      return res.status(200).json({
        success: true,
        data: user,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };


const getAllUsers = async (req, res) => {
  try {
    const {
      user_type_id,
      status_id,
      keyword,
      page = 1,
      limit = 20,
      sort_by = "createdAt",
      sort_order = "DESC",
    } = req.body;
    const pageNumber = Math.max(parseInt(page) || 1, 1);
    const pageLimit = Math.min(Math.max(parseInt(limit) || 12, 1), 100);
    const offset = (pageNumber - 1) * pageLimit;
    const where = {};

    // User Type Filter
    if (user_type_id) {
      where.user_type_id = user_type_id;
    }

    // User Status Filter
    if (status_id) {
      where.status_id = status_id;
    }

    // Keyword Search
    if (keyword && keyword.trim()) {
      where[Op.or] = [
        { name: { [Op.like]: `%${keyword.trim()}%` } },
        { email: { [Op.like]: `%${keyword.trim()}%` } },
        { phone: { [Op.like]: `%${keyword.trim()}%` } },
      ];
    }
    const allowedSortFields = [
      "id",
      "name",
      "email",
      "createdAt",
      "updatedAt",
    ];

    const sortField = allowedSortFields.includes(sort_by)
      ? sort_by
      : "createdAt";

    const sortDirection =
      sort_order.toUpperCase() === "ASC" ? "ASC" : "DESC";
    
    const { count, rows } = await UserModel.findAndCountAll({
      where,
      attributes: {
        exclude: ["password"],
      },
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
          required: false,
        },
        {
          model: InfluencerProfileModel,
          required: false,
        },
      ],
      distinct: true,
      limit: pageLimit,
      offset,
      order: [[sortField, sortDirection]],
    });

    return res.status(200).json({
      success: true,
      message: "Users fetched successfully.",
      total: count,
      current_page: pageNumber,
      per_page: pageLimit,
      total_pages: Math.ceil(count / pageLimit),
      data: rows,
    });

  } catch (error) {
    console.error("Get All Users Error:", error);

    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

  /**
   * @description Update authenticated user's profile (name, phone, country, city, bio)
   * @param req
   * @param res
   * @returns Updated user profile
   */
  const updateMyProfile = async (req, res) => {
    try {
      const userId = req.user.id;
      const { name, phone, country, city, nationality, bio } = req.body;

      const user = await UserModel.findByPk(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found.",
        });
      }

      const updates = {};
      if (name != null) updates.name = name;
      if (phone != null) updates.phone = phone;
      if (country != null) updates.country = country;
      if (city != null) updates.city = city;
      if (bio != null) updates.bio = bio;
      if (nationality != null) updates.nationality = nationality;
      
      await user.update(updates);
      const { password: _, ...userData } = user.toJSON();
      return res.status(200).json({
        success: true,
        message: "Profile updated.",
        data: userData,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };

  const updateUserProfile = async (req, res) => {
    try {
      const userId = req.body.id;
      const { name, phone, country, city, nationality, bio, user_type_id, status_id } = req.body;

      const user = await UserModel.findByPk(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found.",
        });
      }

      const updates = {};
      if (name != null) updates.name = name;
      if (phone != null) updates.phone = phone;
      if (country != null) updates.country = country;
      if (city != null) updates.city = city;
      if (bio != null) updates.bio = bio;
      if (nationality != null) updates.nationality = nationality;
      if (user_type_id != null) updates.user_type_id = user_type_id;
      if (status_id != null) updates.status_id = status_id;
      
      await user.update(updates);
      const { password: _, ...userData } = user.toJSON();
      return res.status(200).json({
        success: true,
        message: "Profile updated.",
        data: userData,
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };

  /**
   * @description Update profile picture (deletes old image from Cloudinary if present)
   * @param req
   * @param res
   * @returns Updated profile picture URL
   */
  const updateProfilePicture = async (req, res) => {
    try {
      const userId = req.user.id;
      const user = await UserModel.findByPk(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found.",
        });
      }
      const file = req.file;
      if (!file || !file.path) {
        return res.status(400).json({
          success: false,
          message: "No image file uploaded. Send the file in form field 'profile_pic'.",
        });
      }

      if (user.profile_pic) {
        await deleteImage(user.profile_pic);
      }

      await user.update({ profile_pic: file.path });
      const { password: _, ...userData } = user.toJSON();
      return res.status(200).json({
        success: true,
        message: "Profile picture updated.",
        data: { ...userData, profile_pic: file.path },
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };

  const updateProfilePictureWithUserId = async (req, res) => {
    try {
      const userId = req.body.user_id;
      const user = await UserModel.findByPk(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found.",
        });
      }
      const file = req.file;
      if (!file || !file.path) {
        return res.status(400).json({
          success: false,
          message: "No image file uploaded. Send the file in form field 'profile_pic'.",
        });
      }

      if (user.profile_pic) {
        await deleteImage(user.profile_pic);
      }

      await user.update({ profile_pic: file.path });
      const { password: _, ...userData } = user.toJSON();
      return res.status(200).json({
        success: true,
        message: "Profile picture updated.",
        data: { ...userData, profile_pic: file.path },
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };

  /**
   * @description Change authenticated user's password
   * @param req
   * @param res
   * @returns Success message
   */
  const changePassword = async (req, res) => {
    try {
      const userId = req.user.id;
      const { current_password, new_password } = req.body;

      if (!current_password || !new_password) {
        return res.status(400).json({
          success: false,
          message: "Current password and New password are required.",
        });
      }

      const user = await UserModel.findByPk(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found.",
        });
      }

      const isMatch = await bcrypt.compare(current_password, user.password);
      if (!isMatch) {
        return res.status(400).json({
          success: false,
          message: "Current password is incorrect.",
        });
      }

      user.password = await bcrypt.hash(new_password, SALT_ROUNDS);
      await user.save();
      return res.status(200).json({
        success: true,
        message: "Password changed successfully.",
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };

  /**
   * @description Deactivate authenticated user account
   * @param req
   * @param res
   * @returns Success message
   */
  const deleteAccount = async (req, res) => {
    try {
      const userId = req.user.id;
      const user = await UserModel.findByPk(userId);
      if (!user) {
        return res.status(404).json({
          success: false,
          message: "User not found.",
        });
      }

      user.is_active = 0;
      user.status_id = 4;
      await user.save();
      return res.status(200).json({
        success: true,
        message: "Account deactivated successfully.",
      });
    } catch (error) {
      return res.status(500).json({
        success: false,
        message: error.message,
      });
    }
  };

const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    const user = await UserModel.findOne({ where: { email } });

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    // Create JWT token (valid for 15 minutes)
    const token = jwt.sign(
      {
        id: user.id,
        type: "reset_password",
      },
      process.env.JWT_PRIVATE_KEY_RESET_PASSWORD, 
      {
        expiresIn: process.env.JWT_RESET_PASSWORD_EXPIRES_IN,
      }
    );

    const resetURL = `${process.env.FRONTEND_URL}/reset-password/${token}`;
    await sendEmail({
      to: user.email,
      subject: "OneHub - UAE Reset Password",
      html: `<!DOCTYPE html>
<html>
<head>
  <meta charset="UTF-8" />
</head>
<body style="margin:0; padding:0; background:#f5f5f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Arial, sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="padding:30px 15px;">
    <tr>
      <td align="center">
        <table width="520" cellpadding="0" cellspacing="0" style="background:#ffffff; border-radius:12px; overflow:hidden; box-shadow:0 6px 25px rgba(0,0,0,0.08);">
          <tr>
            <td style="background:#c9a227; padding:35px 30px; text-align:center; color:#ffffff;">
              <img src="https://onehub.ae/wp-content/uploads/2023/10/One-Hub-Logo.webp" width="70" style="margin-bottom:15px;"/>
              <h2 style="margin:0; font-size:22px; font-weight:600;">
                Reset Your Password Securely
              </h2>
              <p style="margin-top:10px; font-size:14px; opacity:0.9;">
                We’ll send you a secure link to reset your password.<br/>
                The link will expire in 15 minutes.
              </p>

            </td>
          </tr>
          <tr>
            <td style="padding:30px; color:#333;">
              <p style="font-size:15px; margin:0 0 15px;">
                Hi <strong>${user.name || "User"}</strong>,
              </p>
              <p style="font-size:14px; line-height:1.6; margin-bottom:25px;">
                We received a request to reset your password. Click the button below to create a new one.
              </p>
              <div style="text-align:center; margin-bottom:25px;">
                <a href="${resetURL}"
                   style="background:#c9a227; color:#ffffff; padding:12px 28px; border-radius:8px; text-decoration:none; font-size:14px; font-weight:500; display:inline-block;">
                  Reset Password
                </a>
              </div>
              <p style="font-size:13px; color:#666; line-height:1.6;">
                If you didn’t request this, you can safely ignore this email.
              </p>
              <p style="font-size:12px; color:#999; word-break:break-all; margin-top:15px;">
                Or copy this link:<br/>
                <a href="${resetURL}" style="color:#c9a227;">${resetURL}</a>
              </p>
            </td>
          </tr>
          <tr>
            <td style="background:#fafafa; text-align:center; padding:20px; font-size:12px; color:#888;">
              © 2026 OneHub. All rights reserved.<br/><br/>
              <a href="https://www.facebook.com/people/Onehub/100064185243040/" target="_blank" style="text-decoration:none;">
                <img src="https://cdn-icons-png.flaticon.com/512/733/733547.png" width="18" alt="Facebook" />
              </a>
              <a href="https://www.instagram.com/onehubuae/" target="_blank" style="margin:0 5px; text-decoration:none;">
                <img src="https://cdn-icons-png.flaticon.com/512/2111/2111463.png" width="18" alt="Instagram" />
              </a>
              <a href="https://www.linkedin.com/company/onehub-ae/" target="_blank" style="margin:0 5px; text-decoration:none;">
                <img src="https://cdn-icons-png.flaticon.com/512/174/174857.png" width="18" alt="LinkedIn" />
              </a>
              <a href="https://www.tiktok.com/@onehub.ae" target="_blank" style="margin:0 5px; text-decoration:none;">
                <img src="https://cdn-icons-png.flaticon.com/512/3046/3046121.png" width="18" alt="TikTok" />
              </a>
              <a href="https://www.snapchat.com/add/onehub.ae" target="_blank" style="margin:0 5px; text-decoration:none;">
                <img src="https://cdn-icons-png.flaticon.com/512/3670/3670147.png" width="18" alt="Snapchat" />
              </a>
              <a href="https://in.pinterest.com/onehubinfluencers/" target="_blank" style="margin:0 5px; text-decoration:none;">
                <img src="https://cdn-icons-png.flaticon.com/512/145/145808.png" width="18" alt="Pinterest" />
              </a>
              <a href="https://x.com/Onehub_ae" target="_blank" style="margin:0 5px; text-decoration:none;">
                <img src="https://cdn-icons-png.flaticon.com/512/5969/5969020.png" width="18" alt="X" />
              </a>
              <a href="https://www.youtube.com/@OnehubUAE" target="_blank" style="margin:0 5px; text-decoration:none;">
                <img src="https://cdn-icons-png.flaticon.com/512/1384/1384060.png" width="18" alt="YouTube" />
              </a>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>`,
    }).catch(err => console.log("Email error:", err));

    return res.status(200).json({
      success: true,
      message: "Reset link sent on registered email.",
    });
  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const nodemailer = require("nodemailer");

const sendEmail = async ({ to, subject, html }) => {
  const transporter = nodemailer.createTransport({
  host: "smtp.gmail.com",
  port: 587,
  secure: false,
  connectionTimeout: 10000,
  greetingTimeout: 10000,
  socketTimeout: 10000,
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS
  }
  });
  await transporter.sendMail({
    from: `"Support" <${process.env.EMAIL_USER}>`,
    to,
    subject,
    html,
  });
};

const resetPassword = async (req, res) => {
  try {
    const { token, password } = req.body;
    if (!token || !password) {
      return res.status(400).json({
        success: false,
        message: "Token and password are required",
      });
    }
    let decoded;
    try {
      decoded = jwt.verify(
        token,
        process.env.JWT_PRIVATE_KEY_RESET_PASSWORD
      );
    } catch (err) {
      return res.status(400).json({
        success: false,
        message: "Invalid or expired token",
      });
    }
    if (decoded.type !== "reset_password") {
      return res.status(400).json({
        success: false,
        message: "Invalid token type",
      });
    }
    const user = await UserModel.findByPk(decoded.id);
    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }
    const hashedPassword = await bcrypt.hash(password, 10);
    user.password = hashedPassword;
    await user.save();
    return res.status(200).json({
      success: true,
      message: "Password reset successful",
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const changePasswordWithId = async (req, res) => {
  try {
    const { id, password } = req.body;

    if (!id || !password) {
      return res.status(400).json({
        success: false,
        message: "User ID and password are required",
      });
    }

    const user = await UserModel.findByPk(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    user.password = hashedPassword;
    await user.save();

    return res.status(200).json({
      success: true,
      message: "Password changed successfully",
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};


const updateUserStatus = async (req, res) => {
  try {
    const { id , is_active, status_id } = req.body;

    if (!id || !is_active) {
      return res.status(400).json({
        success: false,
        message: "User ID and valid is_active status are required",
      });
    }

    const user = await UserModel.findByPk(id);

    if (!user) {
      return res.status(404).json({
        success: false,
        message: "User not found",
      });
    }

    user.is_active = is_active;
    user.status_id = status_id;
    await user.save();

    return res.status(200).json({
      success: true,
      message: `User status successfully`,
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const getUserStatus = async (req, res) => {
  try {
    const statuses = await UserStatusModel.findAll({
      attributes: ["id", "status_name", "description"],
      order: [["id", "ASC"]],
    });

    return res.status(200).json({
      success: true,
      message: "User statuses fetched successfully",
      data: statuses,
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

const getUserTypes = async (req, res) => {
  try {
    const types = await UserTypeModel.findAll({
      attributes: ["id", "name", "type_name"],
      order: [["id", "ASC"]],
    });

    return res.status(200).json({
      success: true,
      message: "User types fetched successfully",
      data: types,
    });

  } catch (error) {
    return res.status(500).json({
      success: false,
      message: error.message,
    });
  }
};

  return {
    registerUser,
    loginUser,
    loginAdminUser,
    logoutUser,
    getMyProfile,
    updateMyProfile,
    updateUserProfile,
    updateProfilePicture,
    changePassword,
    changePasswordWithId,
    deleteAccount,
    forgotPassword,
    resetPassword,
    checkEmailExists,
    updateUserStatus,
    getAllUsers,
    getUserStatus,
    getUserTypes,
    updateProfilePictureWithUserId,
  };
};

module.exports = UserController;
