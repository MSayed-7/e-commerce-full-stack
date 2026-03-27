'use strict';

const express = require('express');
const { body, param } = require('express-validator');
const router = express.Router();

const {
  getAllCategories,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
} = require('../controllers/category.controller');
const { authenticate, authorize } = require('../middleware/auth.middleware');
const validate = require('../middleware/validate.middleware');

const objectIdRule = param('id').isMongoId().withMessage('Invalid category ID');
const nameRule = body('name').trim().notEmpty().withMessage('Name is required').isLength({ min: 2, max: 100 });


router.get('/', getAllCategories);
router.get('/:id', [objectIdRule], validate, getCategoryById);


router.post('/', authenticate, authorize('admin'), [nameRule], validate, createCategory);
router.put('/:id', authenticate, authorize('admin'), [objectIdRule, nameRule], validate, updateCategory);
router.delete('/:id', authenticate, authorize('admin'), [objectIdRule], validate, deleteCategory);

module.exports = router;
