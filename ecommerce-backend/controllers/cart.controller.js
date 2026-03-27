"use strict";

const Cart = require("../models/cart.model");
const CartItem = require("../models/cartItem.model");
const Product = require("../models/product.model");
const { findOrCreateCart, buildCartResponse } = require("../utils/cartService");
const { sendSuccess, sendError } = require("../utils/response");

const resolveIdentifier = (req) => {
  if (req.user) return { userId: req.user._id.toString() };
  const sessionId = req.headers["x-session-id"] || req.query.session_id;
  if (!sessionId) return null;
  return { sessionId };
};

const getCart = async (req, res, next) => {
  try {
    const identifier = resolveIdentifier(req);
    if (!identifier)
      return sendError(
        res,
        400,
        "Session ID is required for guest cart. Send X-Session-Id header.",
      );

    const cart = await findOrCreateCart(identifier);
    const payload = await buildCartResponse(cart._id);

    return sendSuccess(res, 200, "Cart retrieved.", {
      cart_id: cart._id,
      ...payload,
    });
  } catch (error) {
    next(error);
  }
};

const addToCart = async (req, res, next) => {
  try {
    const identifier = resolveIdentifier(req);
    if (!identifier)
      return sendError(res, 400, "Session ID is required for guest cart.");

    const { product_id, quantity } = req.body;
    const qty = parseInt(quantity);

    const product = await Product.findOne({
      _id: product_id,
      is_deleted: false,
    });
    if (!product) return sendError(res, 404, "Product not found.");

    if (product.stock_quantity < qty) {
      return sendError(
        res,
        409,
        `Insufficient stock. Available: ${product.stock_quantity}.`,
      );
    }

    const cart = await findOrCreateCart(identifier);

    const existing = await CartItem.findOne({ cart_id: cart._id, product_id });
    if (existing) {
      const newQty = existing.quantity + qty;
      if (product.stock_quantity < newQty) {
        return sendError(
          res,
          409,
          `Insufficient stock. Available: ${product.stock_quantity}, already in cart: ${existing.quantity}.`,
        );
      }
      existing.quantity = newQty;
      existing.unit_price = product.price;
      await existing.save();
    } else {
      await CartItem.create({
        cart_id: cart._id,
        product_id,
        quantity: qty,
        unit_price: product.price,
      });
    }

    const payload = await buildCartResponse(cart._id);
    return sendSuccess(res, 200, "Product added to cart.", {
      cart_id: cart._id,
      ...payload,
    });
  } catch (error) {
    next(error);
  }
};

const updateCartItem = async (req, res, next) => {
  try {
    const identifier = resolveIdentifier(req);
    if (!identifier)
      return sendError(res, 400, "Session ID is required for guest cart.");

    const { quantity } = req.body;
    const qty = parseInt(quantity);

    const cart = await findOrCreateCart(identifier);
    const item = await CartItem.findOne({
      _id: req.params.itemId,
      cart_id: cart._id,
    });
    if (!item) return sendError(res, 404, "Cart item not found.");

    const product = await Product.findOne({
      _id: item.product_id,
      is_deleted: false,
    });
    if (!product) return sendError(res, 404, "Product is no longer available.");

    if (product.stock_quantity < qty) {
      return sendError(
        res,
        409,
        `Insufficient stock. Available: ${product.stock_quantity}.`,
      );
    }

    item.quantity = qty;
    await item.save();

    const payload = await buildCartResponse(cart._id);
    return sendSuccess(res, 200, "Cart item updated.", {
      cart_id: cart._id,
      ...payload,
    });
  } catch (error) {
    next(error);
  }
};

const removeCartItem = async (req, res, next) => {
  try {
    const identifier = resolveIdentifier(req);
    if (!identifier)
      return sendError(res, 400, "Session ID is required for guest cart.");

    const cart = await findOrCreateCart(identifier);
    const item = await CartItem.findOneAndDelete({
      _id: req.params.itemId,
      cart_id: cart._id,
    });
    if (!item) return sendError(res, 404, "Cart item not found.");

    const payload = await buildCartResponse(cart._id);
    return sendSuccess(res, 200, "Item removed from cart.", {
      cart_id: cart._id,
      ...payload,
    });
  } catch (error) {
    next(error);
  }
};

const clearCart = async (req, res, next) => {
  try {
    const identifier = resolveIdentifier(req);
    if (!identifier)
      return sendError(res, 400, "Session ID is required for guest cart.");

    const cart = await Cart.findOne(
      identifier.userId
        ? { user_id: identifier.userId }
        : { session_id: identifier.sessionId },
    );
    if (!cart) return sendSuccess(res, 200, "Cart is already empty.");

    await CartItem.deleteMany({ cart_id: cart._id });
    return sendSuccess(res, 200, "Cart cleared.", {
      cart_id: cart._id,
      items: [],
      cart_total: 0,
      item_count: 0,
      price_alerts: [],
    });
  } catch (error) {
    next(error);
  }
};

const mergeCart = async (req, res, next) => {
  try {
    if (!req.user) return sendError(res, 401, "Authentication required.");

    const sessionId = req.body.session_id || req.headers["x-session-id"];
    if (!sessionId)
      return sendError(res, 400, "session_id is required to merge.");

    const { mergeGuestCartIntoUserCart } = require("../utils/cartService");
    await mergeGuestCartIntoUserCart(sessionId, req.user._id.toString());

    const cart = await findOrCreateCart({ userId: req.user._id.toString() });
    const payload = await buildCartResponse(cart._id);

    return sendSuccess(res, 200, "Guest cart merged into user cart.", {
      cart_id: cart._id,
      ...payload,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getCart,
  addToCart,
  updateCartItem,
  removeCartItem,
  clearCart,
  mergeCart,
};
