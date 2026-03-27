"use strict";

const mongoose = require("mongoose");


const orderItemSchema = new mongoose.Schema(
  {
    order_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Order",
      required: [true, "order_id is required"],
    },
    product_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Product",
      required: [true, "product_id is required"],
    },
    product_name: {
      type: String,
      required: [true, "product_name is required"],
      trim: true,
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
    unit_price: {
      type: Number,
      required: [true, "unit_price is required"],
      min: [0, "unit_price cannot be negative"],
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);


orderItemSchema.virtual("total_price").get(function () {
  return parseFloat((this.quantity * this.unit_price).toFixed(2));
});





module.exports = mongoose.model("OrderItem", orderItemSchema);
