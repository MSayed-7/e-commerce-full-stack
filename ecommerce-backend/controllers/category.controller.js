"use strict";

const Category = require("../models/category.model");
const Subcategory = require("../models/subcategory.model");
const Product = require("../models/product.model");
const {
  sendSuccess,
  sendError,
  buildPaginationMeta,
} = require("../utils/response");

const getAllCategories = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const [categories, total] = await Promise.all([
      Category.find().sort({ name: 1 }).skip(skip).limit(limit),
      Category.countDocuments(),
    ]);

    return sendSuccess(
      res,
      200,
      "Categories retrieved.",
      categories,
      buildPaginationMeta(total, page, limit),
    );
  } catch (error) {
    next(error);
  }
};

const getAllCategoriesWithSub = async (req, res, next) => {
  try {
    const categories = await Category.find().sort({ name: 1 });

    const result = await Promise.all(
      categories.map(async (cat) => {
        const subs = await Subcategory.find({ category_id: cat._id }).sort({
          name: 1,
        });
        return {
          ...cat.toObject(),
          subcategories: subs,
        };
      }),
    );

    return sendSuccess(
      res,
      200,
      "Categories with subcategories retrieved.",
      result,
    );
  } catch (error) {
    next(error);
  }
};

const getCategoryById = async (req, res, next) => {
  try {
    const category = await Category.findById(req.params.id);
    if (!category) return sendError(res, 404, "Category not found.");
    return sendSuccess(res, 200, "Category retrieved.", category);
  } catch (error) {
    next(error);
  }
};

const createCategory = async (req, res, next) => {
  try {
    const category = await Category.create({ name: req.body.name });
    return sendSuccess(res, 201, "Category created.", category);
  } catch (error) {
    next(error);
  }
};

const updateCategory = async (req, res, next) => {
  try {
    const category = await Category.findByIdAndUpdate(
      req.params.id,
      { $set: { name: req.body.name } },
      { new: true, runValidators: true },
    );
    if (!category) return sendError(res, 404, "Category not found.");
    return sendSuccess(res, 200, "Category updated.", category);
  } catch (error) {
    next(error);
  }
};

const deleteCategory = async (req, res, next) => {
  try {
    const subcategoryCount = await Subcategory.countDocuments({
      category_id: req.params.id,
    });
    if (subcategoryCount > 0) {
      return sendError(
        res,
        409,
        "Cannot delete category with existing subcategories. Remove subcategories first.",
      );
    }

    const productCount = await Product.countDocuments({
      category_id: req.params.id,
      is_deleted: false,
    });
    if (productCount > 0) {
      return sendError(
        res,
        409,
        "Cannot delete category with existing products. Remove products first.",
      );
    }

    const category = await Category.findByIdAndDelete(req.params.id);
    if (!category) return sendError(res, 404, "Category not found.");

    return sendSuccess(res, 200, "Category deleted.");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllCategories,
  getAllCategoriesWithSub,
  getCategoryById,
  createCategory,
  updateCategory,
  deleteCategory,
};
