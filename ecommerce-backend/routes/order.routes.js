"use strict";

const express = require("express");
const { body, param, query } = require("express-validator");
const router = express.Router();

const {
  placeOrder,
  getOrders,
  getOrderById,
  cancelOrder,
  updateOrderStatus,
  getOrderItems,
  updateOrderItemQuantity,
  removeItemFromOrder,
} = require("../controllers/order.controller");

const { authenticate, authorize } = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");

const { ORDER_STATUSES } = require("../models/order.model");

const objectIdRule = param("id").isMongoId().withMessage("Invalid order ID");

router.use(authenticate);

router.post(
  "/",
  [
    body("phone")
      .optional()
      .matches(/^\+?[0-9]{7,15}$/)
      .withMessage("Invalid phone number"),
    body("address").notEmpty().withMessage("Delivery address is required"),
    body("address.street").optional().isString(),
    body("address.city").notEmpty().withMessage("City is required"),
    body("address.country").notEmpty().withMessage("Country is required"),
    body("address.zip").optional().isString(),
  ],
  validate,
  placeOrder,
);

router.get(
  "/",
  [
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 100 }),
    query("status")
      .optional()
      .isIn(ORDER_STATUSES)
      .withMessage("Invalid status filter"),
    query("user_id")
      .optional()
      .isMongoId()
      .withMessage("Invalid user_id filter"),
  ],
  validate,
  getOrders,
);

router.get("/:id", [objectIdRule], validate, getOrderById);

router.get("/:id/items", [objectIdRule], validate, getOrderItems);

router.patch("/:id/cancel", [objectIdRule], validate, cancelOrder);

router.patch(
  "/:id/status",
  authorize("admin"),
  [
    objectIdRule,
    body("status")
      .isIn(ORDER_STATUSES)
      .withMessage(`Status must be one of: ${ORDER_STATUSES.join(", ")}`),
  ],
  validate,
  updateOrderStatus,
);
router.patch(
  "/:id/items/:productId",
  [objectIdRule],
  validate,
  updateOrderItemQuantity,
);
router.delete(
  "/:id/items/:productId",
  [objectIdRule],
  validate,
  removeItemFromOrder,
);
module.exports = router;
