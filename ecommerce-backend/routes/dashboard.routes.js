'use strict';

const express = require('express');
const { query } = require('express-validator');
const router = express.Router();

const {
  getDashboardOverview,
  getSalesSummary,
  getOrdersByDate,
  getOrdersByStatus,
  getTopProducts,
  getTopCustomers,
  exportOrders,
  exportProducts,
  exportUsers,
} = require('../controllers/dashboard.controller');

const { authenticate, authorize } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');


router.use(authenticate, authorize('admin'));


const dateRangeRules = [
  query('from').optional().isISO8601().withMessage('"from" must be a valid ISO date (e.g. 2024-01-01)'),
  query('to').optional().isISO8601().withMessage('"to" must be a valid ISO date (e.g. 2024-12-31)'),
];


router.get('/', getDashboardOverview);


router.get('/sales', [...dateRangeRules], validate, getSalesSummary);


router.get(
  '/orders-by-date',
  [
    ...dateRangeRules,
    query('group_by').optional().isIn(['day', 'month', 'year']).withMessage('group_by must be day, month, or year'),
    query('status').optional().isString(),
  ],
  validate,
  getOrdersByDate
);


router.get('/orders-by-status', [...dateRangeRules], validate, getOrdersByStatus);


router.get(
  '/top-products',
  [
    ...dateRangeRules,
    query('limit').optional().isInt({ min: 1, max: 50 }),
  ],
  validate,
  getTopProducts
);


router.get(
  '/top-customers',
  [
    ...dateRangeRules,
    query('limit').optional().isInt({ min: 1, max: 50 }),
  ],
  validate,
  getTopCustomers
);




router.get(
  '/export/orders',
  [
    ...dateRangeRules,
    query('format').optional().isIn(['json', 'csv']).withMessage('format must be "json" or "csv"'),
    query('status').optional().isString(),
  ],
  validate,
  exportOrders
);


router.get(
  '/export/products',
  [
    query('format').optional().isIn(['json', 'csv']),
    query('low_stock').optional().isBoolean(),
  ],
  validate,
  exportProducts
);


router.get(
  '/export/users',
  [
    query('format').optional().isIn(['json', 'csv']),
    query('role').optional().isIn(['user', 'admin']),
    query('is_active').optional().isBoolean(),
  ],
  validate,
  exportUsers
);

module.exports = router;
