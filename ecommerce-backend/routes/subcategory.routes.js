"use strict";

const express = require("express");
const { body, param } = require("express-validator");
const router = express.Router();

const {
  getAllSubcategories,
  getSubcategoryById,
  getSubcategoriesByCategory, 
  createSubcategory,
  updateSubcategory,
  deleteSubcategory,
} = require("../controllers/subcategory.controller");

const { authenticate, authorize } = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");

const objectIdRule = param("id")
  .isMongoId()
  .withMessage("Invalid subcategory ID");

router.get("/", getAllSubcategories);

router.get(
  "/category/:category_id",
  [param("category_id").isMongoId().withMessage("Invalid category ID")],
  validate,
  getSubcategoriesByCategory,
);

router.get("/:id", [objectIdRule], validate, getSubcategoryById);

router.post(
  "/",
  authenticate,
  authorize("admin"),
  [
    body("name")
      .trim()
      .notEmpty()
      .withMessage("Name is required")
      .isLength({ min: 2, max: 100 }),
    body("category_id")
      .isMongoId()
      .withMessage("Valid category_id is required"),
  ],
  validate,
  createSubcategory,
);

router.put(
  "/:id",
  authenticate,
  authorize("admin"),
  [
    objectIdRule,
    body("name").optional().trim().isLength({ min: 2, max: 100 }),
    body("category_id")
      .optional()
      .isMongoId()
      .withMessage("Valid category_id is required"),
  ],
  validate,
  updateSubcategory,
);

router.delete(
  "/:id",
  authenticate,
  authorize("admin"),
  [objectIdRule],
  validate,
  deleteSubcategory,
);

module.exports = router;
