'use strict';

const Notification = require('../models/notification.model');
const { sendSuccess, sendError, buildPaginationMeta } = require('../utils/response');


const getNotifications = async (req, res, next) => {
  try {
    const page  = Math.max(1, parseInt(req.query.page)  || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const skip  = (page - 1) * limit;

    let filter;
    if (req.user.role === 'admin') {
      
      filter = { $or: [{ user_id: null }, { user_id: req.user._id }] };
      if (req.query.type) filter.type = req.query.type;
    } else {
      filter = { user_id: req.user._id };
    }

    if (req.query.is_read !== undefined) {
      filter.is_read = req.query.is_read === 'true';
    }

    const [notifications, total, unreadCount] = await Promise.all([
      Notification.find(filter)
        .sort({ created_at: -1 })
        .skip(skip)
        .limit(limit),
      Notification.countDocuments(filter),
      Notification.countDocuments({ ...filter, is_read: false }),
    ]);

    return sendSuccess(
      res, 200, 'Notifications retrieved.',
      notifications,
      { ...buildPaginationMeta(total, page, limit), unread_count: unreadCount }
    );
  } catch (error) {
    next(error);
  }
};


const markAsRead = async (req, res, next) => {
  try {
    const filter = { _id: req.params.id };
    
    if (req.user.role !== 'admin') filter.user_id = req.user._id;

    const notification = await Notification.findOneAndUpdate(
      filter,
      { $set: { is_read: true } },
      { new: true }
    );

    if (!notification) return sendError(res, 404, 'Notification not found.');
    return sendSuccess(res, 200, 'Notification marked as read.', notification);
  } catch (error) {
    next(error);
  }
};


const markAllAsRead = async (req, res, next) => {
  try {
    const filter =
      req.user.role === 'admin'
        ? { $or: [{ user_id: null }, { user_id: req.user._id }], is_read: false }
        : { user_id: req.user._id, is_read: false };

    const result = await Notification.updateMany(filter, { $set: { is_read: true } });
    return sendSuccess(res, 200, `${result.modifiedCount} notification(s) marked as read.`);
  } catch (error) {
    next(error);
  }
};


const deleteNotification = async (req, res, next) => {
  try {
    const notification = await Notification.findByIdAndDelete(req.params.id);
    if (!notification) return sendError(res, 404, 'Notification not found.');
    return sendSuccess(res, 200, 'Notification deleted.');
  } catch (error) {
    next(error);
  }
};


const getUnreadCount = async (req, res, next) => {
  try {
    const filter =
      req.user.role === 'admin'
        ? { $or: [{ user_id: null }, { user_id: req.user._id }], is_read: false }
        : { user_id: req.user._id, is_read: false };

    const count = await Notification.countDocuments(filter);
    return sendSuccess(res, 200, 'Unread count retrieved.', { unread_count: count });
  } catch (error) {
    next(error);
  }
};

module.exports = { getNotifications, markAsRead, markAllAsRead, deleteNotification, getUnreadCount };
