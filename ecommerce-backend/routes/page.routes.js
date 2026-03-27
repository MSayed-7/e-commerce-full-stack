'use strict';

const express = require('express');
const { body, param } = require('express-validator');
const router = express.Router();

const {
  getAllPages,
  getPageBySlug,
  createPage,
  updatePage,
  deletePage,
  getAllowedSlugs,
} = require('../controllers/page.controller');

const { authenticate, authorize } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');
const { ALLOWED_SLUGS } = require('../models/page.model');


const optionalAuth = (req, res, next) => {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    return require('../middleware/auth.middleware').authenticate(req, res, next);
  }
  next();
};

const slugParam = param('slug')
  .isIn(ALLOWED_SLUGS)
  .withMessage(`Slug must be one of: ${ALLOWED_SLUGS.join(', ')}`);

const bodyRules = [
  body('title').optional().trim().isLength({ min: 2, max: 200 }).withMessage('Title must be 2–200 characters'),
  body('content').optional().trim().notEmpty().withMessage('Content cannot be empty'),
  body('is_published').optional().isBoolean(),
];




router.get('/slugs', getAllowedSlugs);


router.get('/', optionalAuth, getAllPages);


router.get('/:slug', optionalAuth, [slugParam], validate, getPageBySlug);




router.post(
  '/',
  authenticate,
  authorize('admin'),
  [
    body('page_slug')
      .trim()
      .isIn(ALLOWED_SLUGS)
      .withMessage(`page_slug must be one of: ${ALLOWED_SLUGS.join(', ')}`),
    body('title').trim().notEmpty().isLength({ min: 2, max: 200 }).withMessage('Title is required'),
    body('content').trim().notEmpty().withMessage('Content is required'),
    ...bodyRules,
  ],
  validate,
  createPage
);


router.put(
  '/:slug',
  authenticate,
  authorize('admin'),
  [slugParam, ...bodyRules],
  validate,
  updatePage
);


router.delete('/:slug', authenticate, authorize('admin'), [slugParam], validate, deletePage);

module.exports = router;
