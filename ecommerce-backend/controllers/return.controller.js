'use strict';

const mongoose = require('mongoose');
const Return = require('../models/return.model');
const Order = require('../models/order.model');
const OrderItem = require('../models/orderItem.model');
const Product = require('../models/product.model');
const { notifyReturnRequest, notifyLowStock } = require('../utils/notificationService');
const { sendSuccess, sendError, buildPaginationMeta } = require('../utils/response');

const LOW_STOCK_THRESHOLD = 5;


const getReturns = async (req, res, next) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page)  || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const skip  = (page - 1) * limit;

    const filter = {};
    if (req.user.role !== 'admin') {
      filter.user_id = req.user._id;
    } else {
      if (req.query.user_id) filter.user_id = req.query.user_id;
    }
    if (req.query.status) filter.status = req.query.status;
    if (req.query.order_id) filter.order_id = req.query.order_id;

    const [returns, total] = await Promise.all([
      Return.find(filter)
        .populate('order_id', 'total_amount status created_at')
        .populate('product_id', 'name image_url')
        .populate('user_id', 'name email')
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limit),
      Return.countDocuments(filter),
    ]);

    return sendSuccess(res, 200, 'Returns retrieved.', returns, buildPaginationMeta(total, page, limit));
  } catch (error) {
    next(error);
  }
};


const getReturnById = async (req, res, next) => {
  try {
    const filter = { _id: req.params.id };
    if (req.user.role !== 'admin') filter.user_id = req.user._id;

    const ret = await Return.findOne(filter)
      .populate('order_id', 'total_amount status')
      .populate('product_id', 'name image_url price')
      .populate('user_id', 'name email')
      .populate('order_item_id', 'quantity unit_price product_name');

    if (!ret) return sendError(res, 404, 'Return request not found.');
    return sendSuccess(res, 200, 'Return retrieved.', ret);
  } catch (error) {
    next(error);
  }
};


const createReturn = async (req, res, next) => {
  try {
    const { order_id, order_item_id, quantity, reason } = req.body;
    const userId = req.user._id;

    
    const order = await Order.findOne({ _id: order_id, user_id: userId });
    if (!order) return sendError(res, 404, 'Order not found.');
    if (!['Delivered', 'Rejected'].includes(order.status)) {
      return sendError(res, 409, `Returns are only allowed for Delivered or Rejected orders. Current status: "${order.status}".`);
    }

    
    const orderItem = await OrderItem.findOne({ _id: order_item_id, order_id });
    if (!orderItem) return sendError(res, 404, 'Order item not found in this order.');

    if (quantity > orderItem.quantity) {
      return sendError(res, 422, `Return quantity (${quantity}) cannot exceed ordered quantity (${orderItem.quantity}).`);
    }

    
    const existingReturn = await Return.findOne({ order_item_id });
    if (existingReturn) {
      return sendError(res, 409, 'A return request has already been submitted for this item.');
    }

    const returnDoc = await Return.create({
      order_id,
      order_item_id,
      product_id: orderItem.product_id,
      user_id: userId,
      quantity: parseInt(quantity),
      reason,
      status: 'pending',
    });

    await returnDoc.populate('product_id', 'name');
    const productName = returnDoc.product_id?.name || 'Unknown Product';

    
    notifyReturnRequest({ returnId: returnDoc._id, userId, productName });

    return sendSuccess(res, 201, 'Return request submitted successfully.', returnDoc);
  } catch (error) {
    next(error);
  }
};


const updateReturnStatus = async (req, res, next) => {
  const session = await mongoose.startSession();
  session.startTransaction();
  try {
    const { status, admin_notes } = req.body;
    const VALID_STATUSES = ['approved', 'rejected', 'refunded'];

    if (!VALID_STATUSES.includes(status)) {
      await session.abortTransaction();
      return sendError(res, 422, `Status must be one of: ${VALID_STATUSES.join(', ')}.`);
    }

    const returnDoc = await Return.findById(req.params.id).session(session);
    if (!returnDoc) {
      await session.abortTransaction();
      return sendError(res, 404, 'Return request not found.');
    }

    if (returnDoc.status !== 'pending' && status !== 'refunded') {
      await session.abortTransaction();
      return sendError(res, 409, `Cannot update a return that is already "${returnDoc.status}".`);
    }

    
    if (status === 'approved' && !returnDoc.stock_restored) {
      const product = await Product.findByIdAndUpdate(
        returnDoc.product_id,
        { $inc: { stock_quantity: returnDoc.quantity } },
        { new: true, session }
      );

      returnDoc.stock_restored = true;

      
      if (product && product.stock_quantity <= LOW_STOCK_THRESHOLD) {
        notifyLowStock({
          productId: product._id,
          productName: product.name,
          stockQuantity: product.stock_quantity,
        });
      }
    }

    returnDoc.status = status;
    if (admin_notes !== undefined) returnDoc.admin_notes = admin_notes;
    await returnDoc.save({ session });
    await session.commitTransaction();

    await returnDoc.populate([
      { path: 'product_id', select: 'name image_url' },
      { path: 'user_id', select: 'name email' },
      { path: 'order_id', select: 'total_amount status' },
    ]);

    return sendSuccess(res, 200, `Return status updated to "${status}".`, returnDoc);
  } catch (error) {
    await session.abortTransaction();
    next(error);
  } finally {
    session.endSession();
  }
};

module.exports = { getReturns, getReturnById, createReturn, updateReturnStatus };
