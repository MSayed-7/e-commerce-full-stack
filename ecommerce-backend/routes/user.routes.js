"use strict";

const express = require("express");
const { body, param } = require("express-validator");
const router = express.Router();

const {
  getAllUsers,
  getUserById,
  updateUser,
  deactivateUser,
  activateUser,
  toggleUserStatus, 
} = require("../controllers/user.controller");
const { authenticate, authorize } = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");

const objectIdRule = param("id").isMongoId().withMessage("Invalid user ID");

router.use(authenticate);

router.get("/", authorize("admin"), getAllUsers);

router.get("/:id", [objectIdRule], validate, getUserById);

router.patch(
  "/:id",
  [
    objectIdRule,
    body("name").optional().trim().isLength({ min: 2, max: 100 }),
    body("phone")
      .optional()
      .matches(/^\+?[0-9]{7,15}$/)
      .withMessage("Invalid phone number"),
    body("gender")
      .optional()
      .isIn(["male", "female", "other", "prefer_not_to_say"]),
    body("role").optional().isIn(["user", "admin"]),
  ],
  validate,
  updateUser,
);

router.patch(
  "/:id/status",
  authorize("admin"),
  [objectIdRule],
  validate,
  toggleUserStatus,
);

router.patch(
  "/:id/deactivate",
  authorize("admin"),
  [objectIdRule],
  validate,
  deactivateUser,
);
router.patch(
  "/:id/activate",
  authorize("admin"),
  [objectIdRule],
  validate,
  activateUser,
);

module.exports = router;
