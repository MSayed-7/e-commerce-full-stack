"use strict";

const mongoose = require("mongoose");

const RETURN_STATUSES = ["pending", "approved", "rejected", "refunded"];

const returnSchema = new mongoose.Schema(
  {
    order_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: [true, "order_id is required"],
    },
    order_item_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "OrderItem",
      required: [true, "order_item_id is required"],
    },
    product_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "product_id is required"],
    },
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "user_id is required"],
    },
    quantity: {
      type: Number,
      required: [true, "quantity is required"],
      min: [1, "Quantity must be at least 1"],
      validate: {
        validator: Number.isInteger,
        message: "Quantity must be an integer",
      },
    },
    reason: {
      type: String,
      required: [true, "Return reason is required"],
      trim: true,
      minlength: [10, "Reason must be at least 10 characters"],
      maxlength: [1000, "Reason cannot exceed 1000 characters"],
    },
    status: {
      type: String,
      enum: {
        values: RETURN_STATUSES,
        message: "Invalid return status: {VALUE}",
      },
      default: "pending",
    },
    admin_notes: {
      type: String,
      trim: true,
      maxlength: [500, "Admin notes cannot exceed 500 characters"],
      default: null,
    },
    
    stock_restored: {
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









module.exports = mongoose.model("Return", returnSchema);
module.exports.RETURN_STATUSES = RETURN_STATUSES;
