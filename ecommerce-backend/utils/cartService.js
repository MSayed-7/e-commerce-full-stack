"use strict";

const Cart = require("../models/cart.model");
const CartItem = require("../models/cartItem.model");

/**
 * Find or create a cart for the given identifier.
 * @param {{ userId?: string, sessionId?: string }} identifier
 * @returns {Promise<Cart>}
 */
const findOrCreateCart = async ({ userId, sessionId }) => {
  const filter = userId ? { user_id: userId } : { session_id: sessionId };
  let cart = await Cart.findOne(filter);
  if (!cart) {
    cart = await Cart.create(
      userId ? { user_id: userId } : { session_id: sessionId },
    );
  }
  return cart;
};

/**
 * Build the full cart response payload with price-change alerts.
 * @param {string} cartId
 * @returns {Promise<object>}
 */
const buildCartResponse = async (cartId) => {
  const items = await CartItem.find({ cart_id: cartId }).populate({
    path: "product_id",
    select: "name price image_url stock_quantity is_deleted",
  });

  let cart_total = 0;
  const priceAlerts = [];

  const lineItems = items.map((item) => {
    const product = item.product_id;

    const currentPrice = product ? product.price : null;
    const hasPriceChanged =
      currentPrice !== null && currentPrice !== item.unit_price;

    if (hasPriceChanged) {
      priceAlerts.push({
        product_id: product._id,
        product_name: product.name,
        old_price: item.unit_price,
        new_price: currentPrice,
      });
    }

    const lineTotal = item.quantity * item.unit_price;

    cart_total += lineTotal;

    return {
      _id: item._id,

      product_id: product
        ? {
            _id: product._id,
            name: product.name,
            price: product.price,
            image_url: product.image_url,
            stock_quantity: product.stock_quantity,
          }
        : null,

      quantity: item.quantity,
      unit_price: item.unit_price,
    };
  });

  return {
    items: lineItems,
    cart_total,
    item_count: lineItems.length,
    price_alerts: priceAlerts,
  };
};
/**
 * Merge a guest cart into a user cart after login.
 * Guest cart is deleted after merge.
 * @param {string} sessionId
 * @param {string} userId
 */
const mergeGuestCartIntoUserCart = async (sessionId, userId) => {
  const guestCart = await Cart.findOne({ session_id: sessionId });
  if (!guestCart) return; 

  const userCart = await findOrCreateCart({ userId });

  const guestItems = await CartItem.find({ cart_id: guestCart._id });

  for (const guestItem of guestItems) {
    const existingItem = await CartItem.findOne({
      cart_id: userCart._id,
      product_id: guestItem.product_id,
    });

    if (existingItem) {
      
      existingItem.quantity += guestItem.quantity;
      existingItem.unit_price = guestItem.unit_price;
      await existingItem.save();
    } else {
      await CartItem.create({
        cart_id: userCart._id,
        product_id: guestItem.product_id,
        quantity: guestItem.quantity,
        unit_price: guestItem.unit_price,
      });
    }
  }

  
  await CartItem.deleteMany({ cart_id: guestCart._id });
  await Cart.findByIdAndDelete(guestCart._id);
};

module.exports = {
  findOrCreateCart,
  buildCartResponse,
  mergeGuestCartIntoUserCart,
};
