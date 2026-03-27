"use strict";

const express = require("express");
const router = express.Router();
const {
  getHomeSettings,
  updateHomeSettings,
} = require("../controllers/homeSettings.controller");
const { authenticate, authorize } = require("../middleware/auth.middleware");
const upload = require("../utils/multer");

const homeUploadFields = upload.any();

router.get("/", getHomeSettings);

router.put(
  "/",
  authenticate,
  authorize("admin"),
  homeUploadFields,
  updateHomeSettings,
);

module.exports = router;
