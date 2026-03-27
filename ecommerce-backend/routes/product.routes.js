const express = require("express");
const { param, query, body } = require("express-validator");
const router = express.Router();

const {
  getAllProducts,
  getLowStockProducts,
  getProductBySlug,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
  restoreProduct,
  getRelatedProducts,
} = require("../controllers/product.controller");

const { authenticate, authorize } = require("../middleware/auth.middleware");
const validate = require("../middleware/validate.middleware");
const upload = require("../utils/upload");

const objectIdRule = param("id").isMongoId().withMessage("Invalid product ID");

router.get(
  "/",
  [
    query("page").optional().isInt({ min: 1 }),
    query("limit").optional().isInt({ min: 1, max: 100 }),
    query("min_price").optional().isFloat({ min: 0 }),
    query("max_price").optional().isFloat({ min: 0 }),
    query("category_id").optional().isMongoId(),
    query("subcategory_id").optional().isMongoId(),
  ],
  validate,
  getAllProducts,
);

router.get("/:id", [objectIdRule], validate, getProductById);

router.get("/slug/:slug", getProductBySlug);

router.get("/related/:slug", getRelatedProducts);

router.get(
  "/admin/low-stock",
  authenticate,
  authorize("admin"),
  getLowStockProducts,
);

router.post(
  "/",
  authenticate,
  authorize("admin"),
  upload.single("image"),
  createProduct,
);
router.put(
  "/:id",
  authenticate,
  authorize("admin"),
  upload.single("image"),
  [objectIdRule],
  updateProduct,
);
router.delete(
  "/:id",
  authenticate,
  authorize("admin"),
  [objectIdRule],
  deleteProduct,
);
router.patch(
  "/:id/restore",
  authenticate,
  authorize("admin"),
  [objectIdRule],
  restoreProduct,
);

module.exports = router;
