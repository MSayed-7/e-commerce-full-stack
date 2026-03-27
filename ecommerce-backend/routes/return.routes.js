'use strict';

const express = require('express');
const { body, param, query } = require('express-validator');
const router = express.Router();

const {
  getReturns,
  getReturnById,
  createReturn,
  updateReturnStatus,
} = require('../controllers/return.controller');

const { authenticate, authorize } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { RETURN_STATUSES } = require('../models/return.model');

const objectIdRule = param('id').isMongoId().withMessage('Invalid return ID');


router.use(authenticate);


router.get(
  '/',
  [
    query('status').optional().isIn(RETURN_STATUSES).withMessage(`Status must be one of: ${RETURN_STATUSES.join(', ')}`),
    query('order_id').optional().isMongoId(),
    query('user_id').optional().isMongoId(),
    query('page').optional().isInt({ min: 1 }),
    query('limit').optional().isInt({ min: 1, max: 100 }),
  ],
  validate,
  getReturns
);


router.get('/:id', [objectIdRule], validate, getReturnById);


router.post(
  '/',
  [
    body('order_id').isMongoId().withMessage('Valid order_id is required'),
    body('order_item_id').isMongoId().withMessage('Valid order_item_id is required'),
    body('quantity').isInt({ min: 1 }).withMessage('Quantity must be a positive integer'),
    body('reason').trim().isLength({ min: 10, max: 1000 }).withMessage('Reason must be 10–1000 characters'),
  ],
  validate,
  createReturn
);


router.patch(
  '/:id/status',
  authorize('admin'),
  [
    objectIdRule,
    body('status')
      .isIn(['approved', 'rejected', 'refunded'])
      .withMessage('Status must be "approved", "rejected", or "refunded"'),
    body('admin_notes').optional().trim().isLength({ max: 500 }),
  ],
  validate,
  updateReturnStatus
);

module.exports = router;
