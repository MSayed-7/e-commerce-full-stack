"use strict";

const mongoose = require("mongoose");

const ORDER_STATUSES = [
  "Pending",
  "Prepared",
  "Shipped",
  "Delivered",
  "Rejected",
  "CancelledByUser",
  "CancelledByAdmin",
];

const CANCELLED_BY = ["user", "admin"];

const addressSchema = new mongoose.Schema(
  {
    street: { type: String, trim: true },
    city: { type: String, trim: true },
    state: { type: String, trim: true },
    country: { type: String, trim: true },
    zip: { type: String, trim: true },
  },
  { _id: false },
);

const orderSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: [true, "user_id is required"],
    },
    total_amount: {
      type: Number,
      required: [true, "total_amount is required"],
      min: [0, "total_amount cannot be negative"],
    },
    status: {
      type: String,
      enum: {
        values: ORDER_STATUSES,
        message: "Invalid order status: {VALUE}",
      },
      default: "Pending",
    },
    cancelled_by: {
      type: String,
      enum: {
        values: CANCELLED_BY,
        message: 'cancelled_by must be "user" or "admin"',
      },
      default: null,
    },
    phone: {
      type: String,
      trim: true,
      match: [/^\+?[0-9]{7,15}$/, "Invalid phone number"],
    },
    address: {
      type: addressSchema,
      required: [true, "Delivery address is required"],
    },
    
    stock_deducted: {
      type: Boolean,
      default: false,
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







orderSchema.virtual("is_cancellable").get(function () {
  return this.status === "Pending";
});

module.exports = mongoose.model("Order", orderSchema);
module.exports.ORDER_STATUSES = ORDER_STATUSES;
