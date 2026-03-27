"use strict";

const mongoose = require("mongoose");
const Order = require("../models/order.model");
const OrderItem = require("../models/orderItem.model");
const Cart = require("../models/cart.model");
const CartItem = require("../models/cartItem.model");
const Product = require("../models/product.model");
const {
  sendSuccess,
  sendError,
  buildPaginationMeta,
} = require("../utils/response");
const {
  notifyNewOrder,
  notifyOrderStatusChanged,
  notifyLowStock,
} = require("../utils/notificationService");

const LOW_STOCK_THRESHOLD = 5;

const ADMIN_TRANSITIONS = {
  Pending: ["Prepared", "Rejected", "CancelledByAdmin"],
  Prepared: ["Shipped", "Rejected", "CancelledByAdmin"],
  Shipped: ["Delivered", "Rejected"],
  Delivered: [],
  Rejected: [],
  CancelledByUser: [],
  CancelledByAdmin: [],
};

const buildOrderResponse = async (order) => {
  const items = await OrderItem.find({ order_id: order._id }).populate(
    "product_id",
    "name price image_url",
  );
  const obj = order.toObject();
  obj.is_cancellable = order.status === "Pending";
  obj.items = items.map((i) => ({
    ...i.toObject(),
    total_price: parseFloat((i.quantity * i.unit_price).toFixed(2)),
  }));
  return obj;
};

const placeOrder = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { phone, address } = req.body;
    const userId = req.user._id.toString();
    const sessionId = req.headers["x-session-id"];
    const cart = await Cart.findOne({
      $or: [{ user_id: userId }, { session_id: sessionId }],
    }).session(session);

    if (!cart) return sendError(res, 400, "Your cart is empty.");

    const cartItems = await CartItem.find({ cart_id: cart._id })
      .populate("product_id", "name price stock_quantity is_deleted")
      .session(session);

    if (!cartItems.length) return sendError(res, 400, "Your cart is empty.");
    const validationErrors = [];
    for (const item of cartItems) {
      const product = item.product_id;
      if (!product || product.is_deleted) {
        validationErrors.push(
          `Product "${product?.name || item.product_id}" is no longer available.`,
        );
      }
    }
    if (validationErrors.length) {
      await session.abortTransaction();
      return sendError(
        res,
        422,
        "Some cart items are unavailable.",
        validationErrors,
      );
    }

    const totalAmount = parseFloat(
      cartItems
        .reduce((sum, item) => sum + item.quantity * item.unit_price, 0)
        .toFixed(2),
    );

    const [order] = await Order.create(
      [
        {
          user_id: userId,
          total_amount: totalAmount,
          status: "Pending",
          phone,
          address,
        },
      ],
      { session },
    );

    const orderItemDocs = cartItems.map((item) => ({
      order_id: order._id,
      product_id: item.product_id._id,
      product_name: item.product_id.name,
      quantity: item.quantity,
      unit_price: item.unit_price,
    }));
    await OrderItem.insertMany(orderItemDocs, { session });

    await CartItem.deleteMany({ cart_id: cart._id }, { session });
    await Cart.findByIdAndDelete(cart._id, { session });

    await session.commitTransaction();

    notifyNewOrder({ orderId: order._id, userId, orderTotal: totalAmount });

    const response = await buildOrderResponse(order);
    return sendSuccess(res, 201, "Order placed successfully.", response);
  } catch (error) {
    if (session.inTransaction()) {
      await session.abortTransaction();
    }
    next(error);
  } finally {
    session.endSession();
  }
};

const getOrders = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.user.role !== "admin") {
      filter.user_id = req.user._id;
    } else {
      if (req.query.user_id) filter.user_id = req.query.user_id;
    }
    if (req.query.status) filter.status = req.query.status;

    const [orders, total] = await Promise.all([
      Order.find(filter)
        .populate("user_id", "name email phone") 
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limit),
      Order.countDocuments(filter),
    ]);

    const ordersWithItems = await Promise.all(orders.map(buildOrderResponse));

    return sendSuccess(
      res,
      200,
      "Orders retrieved.",
      ordersWithItems,
      buildPaginationMeta(total, page, limit),
    );
  } catch (error) {
    next(error);
  }
};

const getOrderById = async (req, res, next) => {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role !== "admin") filter.user_id = req.user._id;

    const order = await Order.findOne(filter).populate(
      "user_id",
      "name email phone",
    );
    if (!order) return sendError(res, 404, "Order not found.");

    const response = await buildOrderResponse(order);
    return sendSuccess(res, 200, "Order retrieved.", response);
  } catch (error) {
    next(error);
  }
};

const cancelOrder = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const order = await Order.findOne({
      _id: req.params.id,
      user_id: req.user._id,
    }).session(session);

    if (!order) return sendError(res, 404, "Order not found.");
    if (order.status !== "Pending") {
      await session.abortTransaction();
      return sendError(
        res,
        409,
        `Order cannot be cancelled. Current status: "${order.status}". Only Pending orders can be cancelled.`,
      );
    }

    order.status = "CancelledByUser";
    order.cancelled_by = "user";
    await order.save({ session });

    await session.commitTransaction();

    const response = await buildOrderResponse(order);
    return sendSuccess(res, 200, "Order cancelled successfully.", response);
  } catch (error) {
    await session.abortTransaction();
    next(error);
  } finally {
    session.endSession();
  }
};

const updateOrderStatus = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { status } = req.body;

    const order = await Order.findById(req.params.id).session(session);
    if (!order) {
      await session.abortTransaction();
      return sendError(res, 404, "Order not found.");
    }

    const allowedNext = ADMIN_TRANSITIONS[order.status] || [];
    if (!allowedNext.includes(status)) {
      await session.abortTransaction();
      return sendError(
        res,
        409,
        `Invalid status transition from "${order.status}" to "${status}". Allowed: [${allowedNext.join(", ") || "none"}].`,
      );
    }

    const previousStatus = order.status;
    order.status = status;

    if (status === "CancelledByAdmin") {
      order.cancelled_by = "admin";
    }

    if (
      previousStatus === "Pending" &&
      status === "Prepared" &&
      !order.stock_deducted
    ) {
      const items = await OrderItem.find({ order_id: order._id }).session(
        session,
      );
      const stockErrors = [];

      for (const item of items) {
        const product = await Product.findById(item.product_id).session(
          session,
        );
        if (!product || product.is_deleted) {
          stockErrors.push(
            `Product "${item.product_name}" is no longer available.`,
          );
          continue;
        }
        if (product.stock_quantity < item.quantity) {
          stockErrors.push(
            `Insufficient stock for "${item.product_name}". Available: ${product.stock_quantity}, required: ${item.quantity}.`,
          );
        }
      }

      if (stockErrors.length) {
        await session.abortTransaction();
        return sendError(
          res,
          409,
          "Stock check failed. Order cannot be prepared.",
          stockErrors,
        );
      }

      for (const item of items) {
        const updatedProduct = await Product.findByIdAndUpdate(
          item.product_id,
          { $inc: { stock_quantity: -item.quantity } },
          { new: true, session },
        );

        if (
          updatedProduct &&
          updatedProduct.stock_quantity <= LOW_STOCK_THRESHOLD
        ) {
          notifyLowStock({
            productId: updatedProduct._id,
            productName: updatedProduct.name,
            stockQuantity: updatedProduct.stock_quantity,
          });
        }
      }

      order.stock_deducted = true;
    }

    if (
      status === "Rejected" &&
      order.stock_deducted &&
      !order.stock_restored
    ) {
      const items = await OrderItem.find({ order_id: order._id }).session(
        session,
      );

      for (const item of items) {
        await Product.findByIdAndUpdate(
          item.product_id,
          { $inc: { stock_quantity: item.quantity } },
          { session },
        );
      }

      order.stock_restored = true;
    }

    await order.save({ session });
    await session.commitTransaction();

    notifyOrderStatusChanged({
      orderId: order._id,
      userId: order.user_id,
      newStatus: status,
    });

    const response = await buildOrderResponse(order);
    return sendSuccess(
      res,
      200,
      `Order status updated to "${status}".`,
      response,
    );
  } catch (error) {
    await session.abortTransaction();
    next(error);
  } finally {
    session.endSession();
  }
};

const getOrderItems = async (req, res, next) => {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role !== "admin") filter.user_id = req.user._id;

    const order = await Order.findOne(filter);
    if (!order) return sendError(res, 404, "Order not found.");

    const items = await OrderItem.find({ order_id: order._id });
    const enriched = items.map((i) => ({
      ...i.toObject(),
      total_price: parseFloat((i.quantity * i.unit_price).toFixed(2)),
    }));

    return sendSuccess(res, 200, "Order items retrieved.", enriched);
  } catch (error) {
    next(error);
  }
};
const updateOrderItemQuantity = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const orderId = req.params.id;
    const productId = req.params.productId;
    const { quantity } = req.body;

    const userId = req.user._id;

    const order = await Order.findOne({
      _id: orderId,
      user_id: userId,
    }).session(session);

    if (!order) {
      await session.abortTransaction();
      console.log("Current User ID from Request:", userId);
      return sendError(
        res,
        404,
        `لم يتم العثور على الطلب رقم ${orderId} لهذا المستخدم.`,
      );
    }

    if (order.status.toLowerCase() !== "pending") {
      await session.abortTransaction();
      return sendError(
        res,
        400,
        `لا يمكن التعديل، حالة الطلب الحالية: ${order.status}`,
      );
    }

    const item = await OrderItem.findOne({
      order_id: orderId,
      product_id: productId,
    }).session(session);

    if (!item) {
      await session.abortTransaction();
      return sendError(res, 404, "هذا المنتج غير موجود في هذا الطلب.");
    }

    item.quantity = quantity;
    await item.save({ session });

    const allItems = await OrderItem.find({ order_id: orderId }).session(
      session,
    );
    order.total_amount = allItems.reduce(
      (sum, i) => sum + i.quantity * i.unit_price,
      0,
    );

    await order.save({ session });
    await session.commitTransaction();

    const response = await buildOrderResponse(order);
    return sendSuccess(res, 200, "تم تحديث الكمية بنجاح.", response);
  } catch (error) {
    if (session.inTransaction()) await session.abortTransaction();
    next(error);
  } finally {
    session.endSession();
  }
};

const removeItemFromOrder = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const id = req.params.id;
    const productId = req.params.productId;
    const userId = req.user._id;

    const order = await Order.findOne({
      _id: id,
      user_id: userId,
    }).session(session);

    if (!order || order.status !== "Pending") {
      await session.abortTransaction();
      return sendError(res, 400, "لا يمكن الحذف من الطلب حالياً.");
    }

    await OrderItem.deleteOne({
      order_id: id,
      product_id: productId,
    }).session(session);

    const allItems = await OrderItem.find({ order_id: id }).session(session);

    if (allItems.length === 0) {
      await session.abortTransaction();
      return sendError(
        res,
        400,
        "لا يمكن ترك الطلب فارغاً، قم بإلغاء الطلب بدلاً من ذلك.",
      );
    }

    order.total_amount = allItems.reduce(
      (sum, i) => sum + i.quantity * i.unit_price,
      0,
    );
    await order.save({ session });

    await session.commitTransaction();
    const response = await buildOrderResponse(order);
    return sendSuccess(res, 200, "تم حذف المنتج وتحديث الإجمالي.", response);
  } catch (error) {
    if (session.inTransaction()) await session.abortTransaction();
    next(error);
  } finally {
    session.endSession();
  }
};

module.exports = {
  placeOrder,
  getOrders,
  getOrderById,
  cancelOrder,
  updateOrderStatus,
  getOrderItems,
  updateOrderItemQuantity,
  removeItemFromOrder,
};
