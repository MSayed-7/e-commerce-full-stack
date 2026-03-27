"use strict";

const mongoose = require("mongoose");

const NOTIFICATION_TYPES = [
  "new_order",
  "low_stock",
  "new_review",
  "order_status_changed",
  "return_request",
  "system",
];

const notificationSchema = new mongoose.Schema(
  {
    
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    type: {
      type: String,
      enum: {
        values: NOTIFICATION_TYPES,
        message: "Invalid notification type: {VALUE}",
      },
      required: [true, "type is required"],
    },
    message: {
      type: String,
      required: [true, "message is required"],
      trim: true,
      maxlength: [500, "Message cannot exceed 500 characters"],
    },
    
    reference_id: {
      type: mongoose.Schema.Types.ObjectId,
      default: null,
    },
    reference_model: {
      type: String,
      enum: ["Order", "Product", "Review", "Return", null],
      default: null,
    },
    is_read: {
      type: Boolean,
      default: false,
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);



module.exports = mongoose.model("Notification", notificationSchema);
module.exports.NOTIFICATION_TYPES = NOTIFICATION_TYPES;
