"use strict";

const Notification = require("../models/notification.model");
const logger = require("./logger");

/**
 * Central notification factory.
 * All notification triggers go through here so the logic stays in one place.
 * Fire-and-forget: errors are logged but never bubble up to the caller.
 *
 * @param {object} opts
 * @param {string}  opts.type           - NOTIFICATION_TYPES value
 * @param {string}  opts.message        - Human-readable message
 * @param {string|null} [opts.userId]   - Target user (null = admin broadcast)
 * @param {string|null} [opts.referenceId]    - Related document _id
 * @param {string|null} [opts.referenceModel] - 'Order'|'Product'|'Review'|'Return'
 */
const notify = async ({
  type,
  message,
  userId = null,
  referenceId = null,
  referenceModel = null,
}) => {
  try {
    await Notification.create({
      user_id: userId,
      type,
      message,
      reference_id: referenceId,
      reference_model: referenceModel,
    });
  } catch (err) {
    logger.error(
      `[NotificationService] Failed to create notification: ${err.message}`,
    );
  }
};

// ── Semantic helpers ──────────────────────────────────────────────────────────

/**
 * Fired when a new order is placed.
 * Creates two notifications: one for the user, one admin broadcast.
 */
const notifyNewOrder = async ({ orderId, userId, orderTotal }) => {
  await notify({
    type: "new_order",
    message: `Your order #${orderId} has been placed successfully. Total: $${orderTotal}.`,
    userId,
    referenceId: orderId,
    referenceModel: "Order",
  });
  // Admin broadcast (userId = null)
  await notify({
    type: "new_order",
    message: `New order #${orderId} placed. Total: $${orderTotal}.`,
    referenceId: orderId,
    referenceModel: "Order",
  });
};

/**
 * Fired when a product's stock falls to or below the threshold.
 */
const notifyLowStock = async ({ productId, productName, stockQuantity }) => {
  await notify({
    type: "low_stock",
    message: `Low stock alert: "${productName}" has only ${stockQuantity} unit(s) remaining.`,
    referenceId: productId,
    referenceModel: "Product",
  });
};

/**
 * Fired when a user submits a new review.
 */
const notifyNewReview = async ({ reviewId, productName, userId }) => {
  await notify({
    type: "new_review",
    message: `New review submitted for "${productName}" — pending moderation.`,
    referenceId: reviewId,
    referenceModel: "Review",
  });
};

/**
 * Fired when an admin changes an order's status.
 */
const notifyOrderStatusChanged = async ({ orderId, userId, newStatus }) => {
  await notify({
    type: "order_status_changed",
    message: `Your order #${orderId} status has been updated to "${newStatus}".`,
    userId,
    referenceId: orderId,
    referenceModel: "Order",
  });
};

/**
 * Fired when a return request is submitted.
 */
const notifyReturnRequest = async ({ returnId, userId, productName }) => {
  await notify({
    type: "return_request",
    message: `Return request submitted for "${productName}".`,
    userId,
    referenceId: returnId,
    referenceModel: "Return",
  });
  // Admin broadcast
  await notify({
    type: "return_request",
    message: `New return request #${returnId} requires review for product "${productName}".`,
    referenceId: returnId,
    referenceModel: "Return",
  });
};

module.exports = {
  notify,
  notifyNewOrder,
  notifyLowStock,
  notifyNewReview,
  notifyOrderStatusChanged,
  notifyReturnRequest,
};
