"use strict";

const jwt = require("jsonwebtoken");
const User = require("../models/user.model");
const { sendError } = require("../utils/response");


const authenticate = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith("Bearer ")) {
      return sendError(res, 401, "Access denied. No token provided.");
    }

    const token = authHeader.split(" ")[1];

    let decoded;
    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch (err) {
      if (err.name === "TokenExpiredError") {
        return sendError(res, 401, "Token has expired. Please log in again.");
      }
      return sendError(res, 401, "Invalid token.");
    }

    const user = await User.findById(decoded.id).select("-password_hash");

    if (!user) {
      return sendError(
        res,
        401,
        "User associated with this token no longer exists.",
      );
    }

    if (!user.is_active) {
      return sendError(
        res,
        403,
        "Your account has been deactivated. Please contact support.",
      );
    }

    req.user = user;
    next();
  } catch (error) {
    next(error);
  }
};

const authorize = (...roles) => {
  return (req, res, next) => {
    if (!req.user) {
      return sendError(res, 401, "Authentication required.");
    }
    if (!roles.includes(req.user.role)) {
      return sendError(
        res,
        403,
        `Access denied. Requires one of: [${roles.join(", ")}].`,
      );
    }
    next();
  };
};

module.exports = { authenticate, authorize };
