"use strict";

const jwt = require("jsonwebtoken");
const User = require("../models/user.model");
const { sendSuccess, sendError } = require("../utils/response");

const signToken = (user) =>
  jwt.sign(
    {
      id: user._id,
      role: user.role,
      name: user.name,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    },
  );

const register = async (req, res, next) => {
  try {
    const { name, email, password, phone, gender, address } = req.body;

    const existing = await User.findOne({ email: email.toLowerCase() });
    if (existing) {
      return sendError(res, 409, "An account with this email already exists.");
    }

    const user = await User.create({
      name,
      email,
      password_hash: password,
      phone,
      gender,
      address,
    });

    const token = signToken(user);

    return sendSuccess(res, 201, "Registration successful.", {
      token,
      user: user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
};

const login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email: email.toLowerCase() }).select(
      "+password_hash",
    );

    if (!user || !(await user.comparePassword(password))) {
      return sendError(res, 401, "Invalid email or password.");
    }

    if (!user.is_active) {
      return sendError(
        res,
        403,
        "Your account has been deactivated. Please contact support.",
      );
    }

    const token = signToken(user);

    return res.status(200).json({
      success: true,
      message: "Login successful.",
      token: token,
      user: user.toSafeObject(),
    });
  } catch (error) {
    next(error);
  }
};

const getMe = async (req, res, next) => {
  try {
    return sendSuccess(res, 200, "Authenticated user retrieved.", req.user);
  } catch (error) {
    next(error);
  }
};

module.exports = { register, login, getMe };
