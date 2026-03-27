"use strict";

const express = require("express");
const { body, param, query } = require("express-validator");
const router = express.Router();

const {
  getReviews,
  getProductReviews,
  getReviewById,
  createReview,
  moderateReview,
  deleteReview,
  getMyReviews,
  getSiteReviews, 
} = require("../controllers/review.controller");

const { authenticate, authorize } = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");

const objectIdRule = param("id").isMongoId().withMessage("Invalid review ID");

router.get("/site-reviews", getSiteReviews);

router.get(
  "/product/:productId",
  [
    param("productId").isMongoId().withMessage("Invalid product ID"),
    query("rating").optional().isInt({ min: 1, max: 5 }),
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 50 }),
  ],
  validate,
  getProductReviews,
);

router.get("/my", authenticate, getMyReviews);

router.post(
  "/",
  authenticate,
  [
    body("product_id")
      .optional()
      .isMongoId()
      .withMessage("Valid product_id is required"),
    body("rating")
      .isInt({ min: 1, max: 5 })
      .withMessage("Rating must be an integer between 1 and 5"),
    body("content")
      .trim()
      .isLength({ min: 10, max: 2000 })
      .withMessage("Content must be 10–2000 characters"),
  ],
  validate,
  createReview,
);

router.get(
  "/",
  authenticate,
  authorize("admin"),
  [
    query("status").optional().isIn(["pending", "approved", "rejected"]),
    query("product_id").optional().isMongoId(),
    query("user_id").optional().isMongoId(),
    query("rating").optional().isInt({ min: 1, max: 5 }),
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 100 }),
  ],
  validate,
  getReviews,
);


router.patch(
  "/:id/moderate",
  authenticate,
  authorize("admin"),
  [
    objectIdRule,
    body("status")
      .isIn(["approved", "rejected"])
      .withMessage('Status must be "approved" or "rejected"'),
  ],
  validate,
  moderateReview,
);

router.get(
  "/:id",
  authenticate,
  authorize("admin"),
  [objectIdRule],
  validate,
  getReviewById,
);

router.delete(
  "/:id",
  authenticate,
  authorize("admin"),
  [objectIdRule],
  validate,
  deleteReview,
);

module.exports = router;
