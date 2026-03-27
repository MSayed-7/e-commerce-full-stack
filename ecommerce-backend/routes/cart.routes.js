"use strict";

const express = require("express");
const { body, param } = require("express-validator");
const router = express.Router();

const {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
  mergeCart,
} = require("../controllers/cart.controller");

const { authenticate } = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");


const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith("Bearer ")) {
    return authenticate(req, res, next);
  }
  next();
};

const itemIdRule = param("itemId")
  .isMongoId()
  .withMessage("Invalid cart item ID");


router.get("/", optionalAuth, getCart);


router.post(
  "/items",
  optionalAuth,
  [
    body("product_id").isMongoId().withMessage("Valid product_id is required"),
    body("quantity")
      .isInt({ min: 1 })
      .withMessage("Quantity must be a positive integer"),
  ],
  validate,
  addToCart,
);


router.patch(
  "/items/:itemId",
  optionalAuth,
  [
    itemIdRule,
    body("quantity")
      .isInt({ min: 1 })
      .withMessage("Quantity must be a positive integer"),
  ],
  validate,
  updateCartItem,
);


router.delete(
  "/items/:itemId",
  optionalAuth,
  [itemIdRule],
  validate,
  removeCartItem,
);


router.delete("/", optionalAuth, clearCart);


router.post(
  "/merge",
  authenticate,
  [
    body("session_id")
      .optional()
      .isString()
      .withMessage("session_id must be a string"),
  ],
  validate,
  mergeCart,
);

module.exports = router;
