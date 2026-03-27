"use strict";

const Review = require("../models/review.model");
const Product = require("../models/product.model");
const Order = require("../models/order.model");
const OrderItem = require("../models/orderItem.model");
const { notifyNewReview } = require("../utils/notificationService");
const {
  sendSuccess,
  sendError,
  buildPaginationMeta,
} = require("../utils/response");

const getReviews = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.user?.role === "admin") {
      if (req.query.status) filter.status = req.query.status;
    } else {
      filter.status = "approved";
    }

    if (req.query.product_id) filter.product_id = req.query.product_id;
    if (req.query.user_id && req.user?.role === "admin")
      filter.user_id = req.query.user_id;

    if (req.query.rating) filter.rating = parseInt(req.query.rating);

    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .populate("user_id", "name")
        .populate("product_id", "name slug")
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limit),
      Review.countDocuments(filter),
    ]);

    return sendSuccess(
      res,
      200,
      "Reviews retrieved.",
      reviews,
      buildPaginationMeta(total, page, limit),
    );
  } catch (error) {
    next(error);
  }
};

const getProductReviews = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const product = await Product.findOne({
      _id: req.params.productId,
      is_deleted: false,
    });
    if (!product) return sendError(res, 404, "Product not found.");

    const filter = { product_id: req.params.productId, status: "approved" };
    if (req.query.rating) filter.rating = parseInt(req.query.rating);

    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .populate("user_id", "name")
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limit),
      Review.countDocuments(filter),
    ]);

    const stats = await Review.aggregate([
      { $match: { product_id: product._id, status: "approved" } },
      {
        $group: {
          _id: null,
          average_rating: { $avg: "$rating" },
          total_reviews: { $sum: 1 },
          rating_breakdown: {
            $push: "$rating",
          },
        },
      },
    ]);

    let summary = { average_rating: 0, total_reviews: 0, rating_breakdown: {} };
    if (stats.length) {
      const breakdown = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
      stats[0].rating_breakdown.forEach((r) => {
        breakdown[r] = (breakdown[r] || 0) + 1;
      });
      summary = {
        average_rating: parseFloat(stats[0].average_rating.toFixed(2)),
        total_reviews: stats[0].total_reviews,
        rating_breakdown: breakdown,
      };
    }

    return sendSuccess(
      res,
      200,
      "Product reviews retrieved.",
      { summary, reviews },
      buildPaginationMeta(total, page, limit),
    );
  } catch (error) {
    next(error);
  }
};
const getSiteReviews = async (req, res, next) => {
  try {
    const reviews = await Review.find({ product_id: null, status: "approved" })
      .populate("user_id", "name")
      .sort({ createdAt: -1 });

    return sendSuccess(res, 200, "Site reviews retrieved.", reviews);
  } catch (error) {
    next(error);
  }
};

const getReviewById = async (req, res, next) => {
  try {
    const filter = { _id: req.params.id };
    if (req.user?.role !== "admin") filter.status = "approved";

    const review = await Review.findOne(filter)
      .populate("user_id", "name")
      .populate("product_id", "name slug")
      .populate("moderated_by", "name");

    if (!review) return sendError(res, 404, "Review not found.");
    return sendSuccess(res, 200, "Review retrieved.", review);
  } catch (error) {
    next(error);
  }
};

const createReview = async (req, res, next) => {
  try {
    const { product_id, content, rating } = req.body;
    const userId = req.user._id;
    let product = null;

    if (product_id) {
      product = await Product.findOne({ _id: product_id, is_deleted: false });
      if (!product) return sendError(res, 404, "Product not found.");
    }

    const existing = await Review.findOne({
      user_id: userId,
      product_id: product_id || null, 
    });

    if (existing) {
      return sendError(res, 409, "You have already submitted a review.");
    }

    const review = await Review.create({
      user_id: userId,
      product_id: product_id || null,
      content,
      rating: parseInt(rating),
      status: "pending",
    });

    notifyNewReview({
      reviewId: review._id,
      productName: product ? product.name : "Site Review (General)",
      userId,
    });

    await review.populate("user_id", "name");

    return sendSuccess(
      res,
      201,
      "Review submitted and pending moderation.",
      review,
    );
  } catch (error) {
    next(error);
  }
};

const moderateReview = async (req, res, next) => {
  try {
    const { status } = req.body;

    if (!["approved", "rejected"].includes(status)) {
      return sendError(res, 422, 'Status must be "approved" or "rejected".');
    }

    const review = await Review.findByIdAndUpdate(
      req.params.id,
      {
        $set: {
          status,
          moderated_at: new Date(),
          moderated_by: req.user._id,
        },
      },
      { new: true, runValidators: true },
    )
      .populate("user_id", "name email")
      .populate("product_id", "name slug")
      .populate("moderated_by", "name");

    if (!review) return sendError(res, 404, "Review not found.");

    return sendSuccess(res, 200, `Review ${status}.`, review);
  } catch (error) {
    next(error);
  }
};

const deleteReview = async (req, res, next) => {
  try {
    const review = await Review.findByIdAndDelete(req.params.id);
    if (!review) return sendError(res, 404, "Review not found.");
    return sendSuccess(res, 200, "Review deleted.");
  } catch (error) {
    next(error);
  }
};

const getMyReviews = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const skip = (page - 1) * limit;

    const filter = { user_id: req.user._id };
    const [reviews, total] = await Promise.all([
      Review.find(filter)
        .populate("product_id", "name slug image_url")
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limit),
      Review.countDocuments(filter),
    ]);

    return sendSuccess(
      res,
      200,
      "Your reviews retrieved.",
      reviews,
      buildPaginationMeta(total, page, limit),
    );
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getReviews,
  getProductReviews,
  getSiteReviews,
  getReviewById,
  createReview,
  moderateReview,
  deleteReview,
  getMyReviews,
};
