'use strict';

const express = require('express');
const { param, query } = require('express-validator');
const router = express.Router();

const {
  getNotifications,
  markAsRead,
  markAllAsRead,
  deleteNotification,
  getUnreadCount,
} = require('../controllers/notification.controller');

const { authenticate, authorize } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { NOTIFICATION_TYPES } = require('../models/notification.model');

const objectIdRule = param('id').isMongoId().withMessage('Invalid notification ID');


router.use(authenticate);


router.get('/unread-count', getUnreadCount);


router.patch('/read-all', markAllAsRead);


router.get(
  '/',
  [
    query('is_read').optional().isBoolean(),
    query('type').optional().isIn(NOTIFICATION_TYPES).withMessage(`Type must be one of: ${NOTIFICATION_TYPES.join(', ')}`),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  validate,
  getNotifications
);


router.patch('/:id/read', [objectIdRule], validate, markAsRead);


router.delete('/:id', authorize('admin'), [objectIdRule], validate, deleteNotification);

module.exports = router;
