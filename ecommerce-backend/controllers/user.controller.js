// "use strict";

// const User = require("../models/user.model");
// const {
//   sendSuccess,
//   sendError,
//   buildPaginationMeta,
// } = require("../utils/response");

// const getAllUsers = async (req, res, next) => {
//   try {
//     const page = Math.max(1, parseInt(req.query.page) || 1);
//     const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
//     const skip = (page - 1) * limit;

//     const filter = {};
//     if (req.query.is_active !== undefined) {
//       filter.is_active = req.query.is_active === "true";
//     }
//     if (req.query.role) {
//       filter.role = req.query.role;
//     }

//     const [users, total] = await Promise.all([
//       User.find(filter).sort({ created_at: -1 }).skip(skip).limit(limit),
//       User.countDocuments(filter),
//     ]);

//     return sendSuccess(
//       res,
//       200,
//       "Users retrieved.",
//       users,
//       buildPaginationMeta(total, page, limit),
//     );
//   } catch (error) {
//     next(error);
//   }
// };

// const getUserById = async (req, res, next) => {
//   try {
//     const user = await User.findById(req.params.id);
//     if (!user) return sendError(res, 404, "User not found.");

//     if (
//       req.user.role !== "admin" &&
//       req.user._id.toString() !== req.params.id
//     ) {
//       return sendError(res, 403, "Access denied.");
//     }

//     return sendSuccess(res, 200, "User retrieved.", user);
//   } catch (error) {
//     next(error);
//   }
// };

// const updateUser = async (req, res, next) => {
//   try {
//     const user = await User.findById(req.params.id).select("+password_hash");
//     if (!user) return sendError(res, 404, "User not found.");

//     // التحقق من الصلاحية
//     if (
//       req.user.role !== "admin" &&
//       req.user._id.toString() !== req.params.id
//     ) {
//       return sendError(res, 403, "Access denied.");
//     }

//     // الحقول المسموح بتعديلها (بدون الإيميل)
//     const { name, phone, gender, address, password, profile_image } = req.body;

//     if (name) user.name = name;
//     if (phone) user.phone = phone;
//     if (gender) user.gender = gender;
//     if (address) user.address = address;
//     // إضافة حقل الصورة إذا كنت ستخزنه كـ URL أو Base64
//     if (profile_image) user.profile_image = profile_image;

//     // إذا كان المستخدم يريد تغيير الباسورد
//     if (password) {
//       if (password.length < 6)
//         return sendError(res, 400, "Password too short.");
//       user.password_hash = password; // الـ Pre-save middleware سيقوم بتشفيره تلقائياً هنا
//     }

//     await user.save(); // استخدام save لضمان عمل التشفير والـ Validation

//     return sendSuccess(
//       res,
//       200,
//       "Profile updated successfully.",
//       user.toSafeObject(),
//     );
//   } catch (error) {
//     next(error);
//   }
// };

// const deactivateUser = async (req, res, next) => {
//   try {
//     if (req.params.id === req.user._id.toString()) {
//       return sendError(res, 400, "You cannot deactivate your own account.");
//     }

//     const user = await User.findByIdAndUpdate(
//       req.params.id,
//       { $set: { is_active: false } },
//       { new: true },
//     );

//     if (!user) return sendError(res, 404, "User not found.");

//     return sendSuccess(res, 200, "User deactivated successfully.", user);
//   } catch (error) {
//     next(error);
//   }
// };

// const activateUser = async (req, res, next) => {
//   try {
//     const user = await User.findByIdAndUpdate(
//       req.params.id,
//       { $set: { is_active: true } },
//       { new: true },
//     );

//     if (!user) return sendError(res, 404, "User not found.");

//     return sendSuccess(res, 200, "User activated successfully.", user);
//   } catch (error) {
//     next(error);
//   }
// };

// module.exports = {
//   getAllUsers,
//   getUserById,
//   updateUser,
//   deactivateUser,
//   activateUser,
// };

"use strict";

const User = require("../models/user.model");
const {
  sendSuccess,
  sendError,
  buildPaginationMeta,
} = require("../utils/response");

const getAllUsers = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.is_active !== undefined) {
      filter.is_active = req.query.is_active === "true";
    }
    if (req.query.role) {
      filter.role = req.query.role;
    }

    const [users, total] = await Promise.all([
      User.find(filter).sort({ created_at: -1 }).skip(skip).limit(limit),
      User.countDocuments(filter),
    ]);

    return sendSuccess(
      res,
      200,
      "Users retrieved.",
      users,
      buildPaginationMeta(total, page, limit),
    );
  } catch (error) {
    next(error);
  }
};

const getUserById = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return sendError(res, 404, "User not found.");

    if (
      req.user.role !== "admin" &&
      req.user._id.toString() !== req.params.id
    ) {
      return sendError(res, 403, "Access denied.");
    }

    return sendSuccess(res, 200, "User retrieved.", user);
  } catch (error) {
    next(error);
  }
};

const updateUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id).select("+password_hash");
    if (!user) return sendError(res, 404, "User not found.");

    if (
      req.user.role !== "admin" &&
      req.user._id.toString() !== req.params.id
    ) {
      return sendError(res, 403, "Access denied.");
    }

    const { name, phone, gender, address, password, profile_image } = req.body;

    if (name) user.name = name;
    if (phone) user.phone = phone;
    if (gender) user.gender = gender;
    if (address) user.address = address;
    if (profile_image) user.profile_image = profile_image;

    if (password) {
      if (password.length < 6)
        return sendError(res, 400, "Password too short.");
      user.password_hash = password;
    }

    await user.save();

    return sendSuccess(
      res,
      200,
      "Profile updated successfully.",
      user.toSafeObject(),
    );
  } catch (error) {
    next(error);
  }
};

const toggleUserStatus = async (req, res, next) => {
  try {
    const { isActive } = req.body;
    if (req.params.id === req.user._id.toString()) {
      return sendError(res, 400, "You cannot change your own status.");
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { is_active: isActive } },
      { new: true },
    );

    if (!user) return sendError(res, 404, "User not found.");

    return sendSuccess(
      res,
      200,
      `User ${isActive ? "activated" : "deactivated"} successfully.`,
      {
        userId: user._id,
        isActive: user.is_active,
      },
    );
  } catch (error) {
    next(error);
  }
};

const deactivateUser = async (req, res, next) => {
  try {
    if (req.params.id === req.user._id.toString()) {
      return sendError(res, 400, "You cannot deactivate your own account.");
    }

    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { is_active: false } },
      { new: true },
    );

    if (!user) return sendError(res, 404, "User not found.");

    return sendSuccess(res, 200, "User deactivated successfully.", user);
  } catch (error) {
    next(error);
  }
};

const activateUser = async (req, res, next) => {
  try {
    const user = await User.findByIdAndUpdate(
      req.params.id,
      { $set: { is_active: true } },
      { new: true },
    );

    if (!user) return sendError(res, 404, "User not found.");

    return sendSuccess(res, 200, "User activated successfully.", user);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllUsers,
  getUserById,
  updateUser,
  deactivateUser,
  activateUser,
  toggleUserStatus, 
};
