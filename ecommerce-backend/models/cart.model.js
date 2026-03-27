"use strict";

const mongoose = require("mongoose");

const cartSchema = new mongoose.Schema(
  {
    user_id: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    session_id: {
      type: String,
      trim: true,
      default: null,
    },
  },
  {
    timestamps: { createdAt: "created_at", updatedAt: "updated_at" },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  },
);






cartSchema.pre("save", function (next) {
  const hasUser = !!this.user_id;
  const hasSession = !!this.session_id;
  if (hasUser === hasSession) {
    return next(
      new Error("Cart must have exactly one of user_id or session_id."),
    );
  }
  next();
});

module.exports = mongoose.model("Cart", cartSchema);
