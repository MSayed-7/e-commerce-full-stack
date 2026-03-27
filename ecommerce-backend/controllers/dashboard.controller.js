"use strict";

const Order = require("../models/order.model");
const OrderItem = require("../models/orderItem.model");
const User = require("../models/user.model");
const Product = require("../models/product.model");
const Review = require("../models/review.model");
const Return = require("../models/return.model");
const { sendSuccess, sendError } = require("../utils/response");

const LOW_STOCK_THRESHOLD = 5;

const parseDateRange = (query) => {
  const from = query.from ? new Date(query.from) : null;
  const to = query.to ? new Date(query.to) : null;

  if (from && isNaN(from.getTime())) throw new Error('Invalid "from" date.');
  if (to && isNaN(to.getTime())) throw new Error('Invalid "to" date.');
  if (from && to && from > to) throw new Error('"from" must be before "to".');

  const range = {};
  if (from) range.$gte = from;
  if (to) {
    to.setHours(23, 59, 59, 999);
    range.$lte = to;
  }
  return Object.keys(range).length ? range : null;
};

const getDashboardOverview = async (req, res, next) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfDay = new Date(now.setHours(0, 0, 0, 0));

    const [
      totalOrders,
      totalOrdersThisMonth,
      pendingOrders,
      totalUsers,
      newUsersThisMonth,
      totalProducts,
      lowStockProducts,
      pendingReviews,
      pendingReturns,
      salesAgg,
      salesThisMonthAgg,
      salesTodayAgg,
    ] = await Promise.all([
      Order.countDocuments(),
      Order.countDocuments({ created_at: { $gte: startOfMonth } }),
      Order.countDocuments({ status: "Pending" }),
      User.countDocuments(),
      User.countDocuments({ created_at: { $gte: startOfMonth } }),
      Product.countDocuments({ is_deleted: false }),
      Product.countDocuments({
        is_deleted: false,
        stock_quantity: { $lte: LOW_STOCK_THRESHOLD },
      }),
      Review.countDocuments({ status: "pending" }),
      Return.countDocuments({ status: "pending" }),
      Order.aggregate([
        { $match: { status: { $in: ["Delivered"] } } },
        { $group: { _id: null, total: { $sum: "$total_amount" } } },
      ]),
      Order.aggregate([
        { $match: { status: "Delivered", created_at: { $gte: startOfMonth } } },
        { $group: { _id: null, total: { $sum: "$total_amount" } } },
      ]),
      Order.aggregate([
        { $match: { status: "Delivered", created_at: { $gte: startOfDay } } },
        { $group: { _id: null, total: { $sum: "$total_amount" } } },
      ]),
    ]);

    return sendSuccess(res, 200, "Dashboard overview retrieved.", {
      sales: {
        total_revenue: parseFloat((salesAgg[0]?.total || 0).toFixed(2)),
        revenue_this_month: parseFloat(
          (salesThisMonthAgg[0]?.total || 0).toFixed(2),
        ),
        revenue_today: parseFloat((salesTodayAgg[0]?.total || 0).toFixed(2)),
      },
      orders: {
        total: totalOrders,
        this_month: totalOrdersThisMonth,
        pending: pendingOrders,
      },
      users: {
        total: totalUsers,
        new_this_month: newUsersThisMonth,
      },
      products: {
        total: totalProducts,
        low_stock: lowStockProducts,
      },
      moderation: {
        pending_reviews: pendingReviews,
        pending_returns: pendingReturns,
      },
    });
  } catch (error) {
    next(error);
  }
};

const getSalesSummary = async (req, res, next) => {
  try {
    let dateRange;
    try {
      dateRange = parseDateRange(req.query);
    } catch (e) {
      return sendError(res, 422, e.message);
    }

    const matchStage = { status: "Delivered" };
    if (dateRange) matchStage.created_at = dateRange;

    const [summary] = await Order.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: null,
          total_revenue: { $sum: "$total_amount" },
          total_orders: { $sum: 1 },
          avg_order_value: { $avg: "$total_amount" },
          max_order_value: { $max: "$total_amount" },
          min_order_value: { $min: "$total_amount" },
        },
      },
    ]);

    return sendSuccess(
      res,
      200,
      "Sales summary retrieved.",
      summary || {
        total_revenue: 0,
        total_orders: 0,
        avg_order_value: 0,
        max_order_value: 0,
        min_order_value: 0,
      },
    );
  } catch (error) {
    next(error);
  }
};

const getOrdersByDate = async (req, res, next) => {
  try {
    let dateRange;
    try {
      dateRange = parseDateRange(req.query);
    } catch (e) {
      return sendError(res, 422, e.message);
    }

    const matchStage = {};
    if (dateRange) matchStage.created_at = dateRange;
    if (req.query.status) matchStage.status = req.query.status;

    const groupBy = req.query.group_by || "day";
    const dateFormat =
      groupBy === "year" ? "%Y" : groupBy === "month" ? "%Y-%m" : "%Y-%m-%d";

    const data = await Order.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: { $dateToString: { format: dateFormat, date: "$created_at" } },
          order_count: { $sum: 1 },
          total_revenue: { $sum: "$total_amount" },
        },
      },
      { $sort: { _id: 1 } },
      {
        $project: {
          _id: 0,
          date: "$_id",
          order_count: 1,
          total_revenue: { $round: ["$total_revenue", 2] },
        },
      },
    ]);

    return sendSuccess(res, 200, "Orders by date retrieved.", data);
  } catch (error) {
    next(error);
  }
};

const getOrdersByStatus = async (req, res, next) => {
  try {
    let dateRange;
    try {
      dateRange = parseDateRange(req.query);
    } catch (e) {
      return sendError(res, 422, e.message);
    }

    const matchStage = {};
    if (dateRange) matchStage.created_at = dateRange;

    const data = await Order.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: "$status",
          count: { $sum: 1 },
          total_revenue: { $sum: "$total_amount" },
        },
      },
      { $sort: { count: -1 } },
      {
        $project: {
          _id: 0,
          status: "$_id",
          count: 1,
          total_revenue: { $round: ["$total_revenue", 2] },
        },
      },
    ]);

    return sendSuccess(res, 200, "Orders by status retrieved.", data);
  } catch (error) {
    next(error);
  }
};

const getTopProducts = async (req, res, next) => {
  try {
    let dateRange;
    try {
      dateRange = parseDateRange(req.query);
    } catch (e) {
      return sendError(res, 422, e.message);
    }

    const topN = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));

    const deliveredOrderIds = await Order.find(
      dateRange
        ? { status: "Delivered", created_at: dateRange }
        : { status: "Delivered" },
    ).distinct("_id");

    const data = await OrderItem.aggregate([
      { $match: { order_id: { $in: deliveredOrderIds } } },
      {
        $group: {
          _id: "$product_id",
          product_name: { $first: "$product_name" },
          total_quantity: { $sum: "$quantity" },
          total_revenue: { $sum: { $multiply: ["$quantity", "$unit_price"] } },
          order_count: { $sum: 1 },
        },
      },
      { $sort: { total_quantity: -1 } },
      { $limit: topN },
      {
        $project: {
          _id: 0,
          product_id: "$_id",
          product_name: 1,
          total_quantity: 1,
          total_revenue: { $round: ["$total_revenue", 2] },
          order_count: 1,
        },
      },
    ]);

    return sendSuccess(res, 200, "Top products retrieved.", data);
  } catch (error) {
    next(error);
  }
};

const getTopCustomers = async (req, res, next) => {
  try {
    let dateRange;
    try {
      dateRange = parseDateRange(req.query);
    } catch (e) {
      return sendError(res, 422, e.message);
    }

    const topN = Math.min(50, Math.max(1, parseInt(req.query.limit) || 10));
    const matchStage = { status: "Delivered" };
    if (dateRange) matchStage.created_at = dateRange;

    const data = await Order.aggregate([
      { $match: matchStage },
      {
        $group: {
          _id: "$user_id",
          order_count: { $sum: 1 },
          total_spent: { $sum: "$total_amount" },
          last_order_at: { $max: "$created_at" },
        },
      },
      { $sort: { total_spent: -1 } },
      { $limit: topN },
      {
        $lookup: {
          from: "users",
          localField: "_id",
          foreignField: "_id",
          as: "user",
        },
      },
      { $unwind: { path: "$user", preserveNullAndEmpty: false } },
      {
        $project: {
          _id: 0,
          user_id: "$_id",
          name: "$user.name",
          email: "$user.email",
          order_count: 1,
          total_spent: { $round: ["$total_spent", 2] },
          last_order_at: 1,
        },
      },
    ]);

    return sendSuccess(res, 200, "Top customers retrieved.", data);
  } catch (error) {
    next(error);
  }
};

const exportOrders = async (req, res, next) => {
  try {
    let dateRange;
    try {
      dateRange = parseDateRange(req.query);
    } catch (e) {
      return sendError(res, 422, e.message);
    }

    const matchStage = {};
    if (dateRange) matchStage.created_at = dateRange;
    if (req.query.status) matchStage.status = req.query.status;

    const format = req.query.format || "json";

    const orders = await Order.find(matchStage)
      .populate("user_id", "name email phone")
      .sort({ created_at: -1 })
      .lean();

    if (format === "csv") {
      const rows = [
        [
          "Order ID",
          "User Name",
          "User Email",
          "Status",
          "Total Amount",
          "Phone",
          "City",
          "Created At",
        ].join(","),
        ...orders.map((o) =>
          [
            o._id,
            `"${o.user_id?.name || ""}"`,
            o.user_id?.email || "",
            o.status,
            o.total_amount,
            o.phone || "",
            `"${o.address?.city || ""}"`,
            new Date(o.created_at).toISOString(),
          ].join(","),
        ),
      ];

      res.setHeader("Content-Type", "text/csv");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="orders_export.csv"',
      );
      return res.send(rows.join("\n"));
    }

    return sendSuccess(res, 200, "Orders export data retrieved.", orders);
  } catch (error) {
    next(error);
  }
};

const exportProducts = async (req, res, next) => {
  try {
    const format = req.query.format || "json";
    const filter = { is_deleted: false };
    if (req.query.low_stock === "true")
      filter.stock_quantity = { $lte: LOW_STOCK_THRESHOLD };

    const products = await Product.find(filter)
      .populate("category_id", "name")
      .populate("subcategory_id", "name")
      .sort({ name: 1 })
      .lean();

    if (format === "csv") {
      const rows = [
        [
          "Product ID",
          "Name",
          "Category",
          "Subcategory",
          "Price",
          "Stock",
          "Low Stock",
          "Created At",
        ].join(","),
        ...products.map((p) =>
          [
            p._id,
            `"${p.name}"`,
            `"${p.category_id?.name || ""}"`,
            `"${p.subcategory_id?.name || ""}"`,
            p.price,
            p.stock_quantity,
            p.stock_quantity <= LOW_STOCK_THRESHOLD ? "YES" : "NO",
            new Date(p.created_at).toISOString(),
          ].join(","),
        ),
      ];

      res.setHeader("Content-Type", "text/csv");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="products_export.csv"',
      );
      return res.send(rows.join("\n"));
    }

    return sendSuccess(res, 200, "Products export data retrieved.", products);
  } catch (error) {
    next(error);
  }
};

const exportUsers = async (req, res, next) => {
  try {
    const format = req.query.format || "json";
    const filter = {};
    if (req.query.is_active !== undefined)
      filter.is_active = req.query.is_active === "true";
    if (req.query.role) filter.role = req.query.role;

    const users = await User.find(filter).sort({ created_at: -1 }).lean();

    if (format === "csv") {
      const rows = [
        [
          "User ID",
          "Name",
          "Email",
          "Phone",
          "Role",
          "Active",
          "Created At",
        ].join(","),
        ...users.map((u) =>
          [
            u._id,
            `"${u.name}"`,
            u.email,
            u.phone || "",
            u.role,
            u.is_active ? "YES" : "NO",
            new Date(u.created_at).toISOString(),
          ].join(","),
        ),
      ];

      res.setHeader("Content-Type", "text/csv");
      res.setHeader(
        "Content-Disposition",
        'attachment; filename="users_export.csv"',
      );
      return res.send(rows.join("\n"));
    }

    return sendSuccess(res, 200, "Users export data retrieved.", users);
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getDashboardOverview,
  getSalesSummary,
  getOrdersByDate,
  getOrdersByStatus,
  getTopProducts,
  getTopCustomers,
  exportOrders,
  exportProducts,
  exportUsers,
};
