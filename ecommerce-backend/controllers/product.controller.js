"use strict";

const path = require("path");
const fs = require("fs");
const Product = require("../models/product.model");
const Category = require("../models/category.model");
const Subcategory = require("../models/subcategory.model");
const {
  sendSuccess,
  sendError,
  buildPaginationMeta,
} = require("../utils/response");

const LOW_STOCK_THRESHOLD = 5;

const buildImageUrl = (req, filename) => {
  return `${req.protocol}://${req.get("host")}/uploads/products/${filename}`;
};

const getAllProducts = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, parseInt(req.query.limit) || 8));
    const skip = (page - 1) * limit;

    const filter = {};
    if (req.user?.role !== "admin") {
      filter.is_deleted = false;
    } else if (req.query.include_deleted !== "true") {
      filter.is_deleted = false;
    }

    if (req.query.search) {
      filter.$text = { $search: req.query.search };
    }

    if (req.query.category_id) {
      filter.category_id = req.query.category_id;
    }

    if (req.query.subcategory_id) {
      filter.subcategory_id = req.query.subcategory_id;
    }

    if (req.query.min_price || req.query.max_price) {
      filter.price = {};
      if (req.query.min_price)
        filter.price.$gte = parseFloat(req.query.min_price);
      if (req.query.max_price)
        filter.price.$lte = parseFloat(req.query.max_price);
    }

    if (req.query.low_stock === "true") {
      filter.stock_quantity = { $lte: LOW_STOCK_THRESHOLD };
    }

    const allowedSortFields = ["price", "created_at", "name", "stock_quantity"];
    const sortField = allowedSortFields.includes(req.query.sort_by)
      ? req.query.sort_by
      : "created_at";
    const sortOrder = req.query.sort_order === "asc" ? 1 : -1;
    const sort = { [sortField]: sortOrder };

    if (req.query.search) sort.score = { $meta: "textScore" };

    const [products, total] = await Promise.all([
      Product.find(
        filter,
        req.query.search ? { score: { $meta: "textScore" } } : {},
      )
        .populate("category_id", "name slug")
        .populate("subcategory_id", "name slug")
        .sort(sort)
        .skip(skip)
        .limit(limit),
      Product.countDocuments(filter),
    ]);

    const data = products.map((p) => {
      const obj = p.toObject();
      obj.is_low_stock = p.stock_quantity <= LOW_STOCK_THRESHOLD;
      return obj;
    });

    return sendSuccess(
      res,
      200,
      "Products retrieved.",
      data,
      buildPaginationMeta(total, page, limit),
    );
  } catch (error) {
    next(error);
  }
};

const getLowStockProducts = async (req, res, next) => {
  try {
    const products = await Product.find({
      is_deleted: false,
      stock_quantity: { $lte: LOW_STOCK_THRESHOLD },
    })
      .populate("category_id", "name slug")
      .populate("subcategory_id", "name slug")
      .sort({ stock_quantity: 1 });

    return sendSuccess(
      res,
      200,
      `Low stock products (≤ ${LOW_STOCK_THRESHOLD} units).`,
      products,
      { count: products.length },
    );
  } catch (error) {
    next(error);
  }
};

const getProductById = async (req, res, next) => {
  try {
    const filter = { _id: req.params.id };
    if (req.user?.role !== "admin") filter.is_deleted = false;

    const product = await Product.findOne(filter)
      .populate("category_id", "name slug")
      .populate("subcategory_id", "name slug");

    if (!product) return sendError(res, 404, "Product not found.");

    const data = product.toObject();
    data.is_low_stock = product.stock_quantity <= LOW_STOCK_THRESHOLD;

    return sendSuccess(res, 200, "Product retrieved.", data);
  } catch (error) {
    next(error);
  }
};

const getProductBySlug = async (req, res, next) => {
  try {
    const product = await Product.findOne({
      slug: req.params.slug,
      is_deleted: false,
    })
      .populate("category_id", "name slug")
      .populate("subcategory_id", "name slug");

    if (!product) {
      return res.status(404).json({
        success: false,
        message: "Product not found",
      });
    }

    res.json({
      success: true,
      message: "Product retrieved successfully",
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

const createProduct = async (req, res, next) => {
  try {
    const {
      name,
      description,
      price,
      stock_quantity,
      category_id,
      subcategory_id,
    } = req.body;

    const categoryExists = await Category.findById(category_id);
    if (!categoryExists) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return sendError(res, 404, "Category not found.");
    }

    if (subcategory_id) {
      const subExists = await Subcategory.findOne({
        _id: subcategory_id,
        category_id,
      });
      if (!subExists) {
        if (req.file) fs.unlink(req.file.path, () => {});
        return sendError(
          res,
          404,
          "Subcategory not found or does not belong to the specified category.",
        );
      }
    }
    console.log(req.body);
    console.log(req.file);
    const productData = {
      name,
      description,
      price: parseFloat(price),
      stock_quantity: parseInt(stock_quantity),
      category_id,
      subcategory_id: subcategory_id || null,
    };

    if (req.file) {
      productData.image_url = buildImageUrl(req, req.file.filename);
    }

    const product = await Product.create(productData);
    await product.populate([
      { path: "category_id", select: "name slug" },
      { path: "subcategory_id", select: "name slug" },
    ]);

    const data = product.toObject();
    data.is_low_stock = product.stock_quantity <= LOW_STOCK_THRESHOLD;

    return sendSuccess(res, 201, "Product created.", data);
  } catch (error) {
    if (req.file) fs.unlink(req.file.path, () => {});
    next(error);
  }
};

const updateProduct = async (req, res, next) => {
  try {
    const product = await Product.findOne({
      _id: req.params.id,
      is_deleted: false,
    });
    if (!product) {
      if (req.file) fs.unlink(req.file.path, () => {});
      return sendError(res, 404, "Product not found.");
    }

    const {
      name,
      description,
      price,
      stock_quantity,
      category_id,
      subcategory_id,
    } = req.body;

    if (category_id) {
      const categoryExists = await Category.findById(category_id);
      if (!categoryExists) {
        if (req.file) fs.unlink(req.file.path, () => {});
        return sendError(res, 404, "Category not found.");
      }
    }

    const effectiveCategoryId = category_id || product.category_id.toString();

    if (subcategory_id) {
      const subExists = await Subcategory.findOne({
        _id: subcategory_id,
        category_id: effectiveCategoryId,
      });
      if (!subExists) {
        if (req.file) fs.unlink(req.file.path, () => {});
        return sendError(
          res,
          404,
          "Subcategory not found or does not belong to the specified category.",
        );
      }
    }

    const updates = {};
    if (name !== undefined) updates.name = name;
    if (description !== undefined) updates.description = description;
    if (price !== undefined) updates.price = parseFloat(price);
    if (stock_quantity !== undefined)
      updates.stock_quantity = parseInt(stock_quantity);
    if (category_id !== undefined) updates.category_id = category_id;
    if (subcategory_id !== undefined)
      updates.subcategory_id = subcategory_id || null;

    if (req.file) {
      if (product.image_url) {
        const oldFilename = path.basename(product.image_url);
        const oldPath = path.join(
          process.env.UPLOAD_PATH || "uploads/products",
          oldFilename,
        );
        fs.unlink(oldPath, () => {});
      }
      updates.image_url = buildImageUrl(req, req.file.filename);
    }

    const updated = await Product.findByIdAndUpdate(
      req.params.id,
      { $set: updates },
      { new: true, runValidators: true },
    )
      .populate("category_id", "name slug")
      .populate("subcategory_id", "name slug");

    const data = updated.toObject();
    data.is_low_stock = updated.stock_quantity <= LOW_STOCK_THRESHOLD;

    return sendSuccess(res, 200, "Product updated.", data);
  } catch (error) {
    if (req.file) fs.unlink(req.file.path, () => {});
    next(error);
  }
};

const deleteProduct = async (req, res, next) => {
  try {
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, is_deleted: false },
      { $set: { is_deleted: true } },
      { new: true },
    );

    if (!product) return sendError(res, 404, "Product not found.");
    return sendSuccess(res, 200, "Product deleted (soft).");
  } catch (error) {
    next(error);
  }
};

const restoreProduct = async (req, res, next) => {
  try {
    const product = await Product.findOneAndUpdate(
      { _id: req.params.id, is_deleted: true },
      { $set: { is_deleted: false } },
      { new: true },
    )
      .populate("category_id", "name slug")
      .populate("subcategory_id", "name slug");

    if (!product) return sendError(res, 404, "Deleted product not found.");
    return sendSuccess(res, 200, "Product restored.", product);
  } catch (error) {
    next(error);
  }
};

const getRelatedProducts = async (req, res) => {
  const product = await Product.findOne({ slug: req.params.slug });

  const related = await Product.find({
    category_id: product.category_id,
    _id: { $ne: product._id },
    is_deleted: false,
  }).limit(4);

  res.json({
    success: true,
    data: related,
  });
};

module.exports = {
  getAllProducts,
  getLowStockProducts,
  getProductBySlug,
  createProduct,
  updateProduct,
  deleteProduct,
  restoreProduct,
  getRelatedProducts,
  getProductById,
};
