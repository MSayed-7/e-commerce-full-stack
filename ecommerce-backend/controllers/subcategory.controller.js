"use strict";

const Subcategory = require("../models/subcategory.model");
const Category = require("../models/category.model");
const Product = require("../models/product.model");
const {
  sendSuccess,
  sendError,
  buildPaginationMeta,
} = require("../utils/response");

const getAllSubcategories = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 20));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.query.category_id) filter.category_id = req.query.category_id;

    const [subcategories, total] = await Promise.all([
      Subcategory.find(filter)
        .populate("category_id", "name slug")
        .sort({ name: 1 })
        .skip(skip)
        .limit(limit),
      Subcategory.countDocuments(filter),
    ]);

    return sendSuccess(
      res,
      200,
      "Subcategories retrieved.",
      subcategories,
      buildPaginationMeta(total, page, limit),
    );
  } catch (error) {
    next(error);
  }
};

const getSubcategoryById = async (req, res, next) => {
  try {
    const sub = await Subcategory.findById(req.params.id).populate(
      "category_id",
      "name slug",
    );
    if (!sub) return sendError(res, 404, "Subcategory not found.");
    return sendSuccess(res, 200, "Subcategory retrieved.", sub);
  } catch (error) {
    next(error);
  }
};

const getSubcategoriesByCategory = async (req, res, next) => {
  try {
    const { category_id } = req.params;
    const subcategories = await Subcategory.find({ category_id }).sort({
      name: 1,
    });
    return sendSuccess(
      res,
      200,
      "Subcategories retrieved by category.",
      subcategories,
    );
  } catch (error) {
    next(error);
  }
};

const createSubcategory = async (req, res, next) => {
  try {
    const { name, category_id } = req.body;

    const categoryExists = await Category.findById(category_id);
    if (!categoryExists)
      return sendError(res, 404, "Parent category not found.");

    const sub = await Subcategory.create({ name, category_id });
    await sub.populate("category_id", "name slug");

    return sendSuccess(res, 201, "Subcategory created.", sub);
  } catch (error) {
    next(error);
  }
};

const updateSubcategory = async (req, res, next) => {
  try {
    const updates = {};
    if (req.body.name) updates.name = req.body.name;
    if (req.body.category_id) {
      const categoryExists = await Category.findById(req.body.category_id);
      if (!categoryExists)
        return sendError(res, 404, "Parent category not found.");
      updates.category_id = req.body.category_id;
    }

    const sub = await Subcategory.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true },
    ).populate("category_id", "name slug");

    if (!sub) return sendError(res, 404, "Subcategory not found.");
    return sendSuccess(res, 200, "Subcategory updated.", sub);
  } catch (error) {
    next(error);
  }
};

const deleteSubcategory = async (req, res, next) => {
  try {
    const productCount = await Product.countDocuments({
      subcategory_id: req.params.id,
      is_deleted: false,
    });
    if (productCount > 0) {
      return sendError(
        res,
        409,
        "Cannot delete subcategory with existing products. Remove products first.",
      );
    }

    const sub = await Subcategory.findByIdAndDelete(req.params.id);
    if (!sub) return sendError(res, 404, "Subcategory not found.");
    return sendSuccess(res, 200, "Subcategory deleted.");
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getAllSubcategories,
  getSubcategoryById,
  getSubcategoriesByCategory, 
  createSubcategory,
  updateSubcategory,
  deleteSubcategory,
};
