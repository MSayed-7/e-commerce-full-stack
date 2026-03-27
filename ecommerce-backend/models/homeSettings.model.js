"use strict";

const mongoose = require("mongoose");

const homeSettingsSchema = new mongoose.Schema(
  {
    hero: {
      topTitle: { type: String, default: "New Arrival 2026" },
      mainTitle: { type: String, default: "Elevate Your Style" },
      description: {
        type: String,
        default:
          "اكتشف تشكيلتنا الحصرية التي تجمع بين الأناقة العصرية والجودة الفائقة.",
      },
      backgroundImage: {
        type: String,
        default: "uploads/products/hero-bg.jpg",
      },
      primaryBtnText: { type: String, default: "تسوق الآن" },
      primaryBtnLink: { type: String, default: "/productlist" },
      outlineBtnText: { type: String, default: "تعرف علينا" },
      outlineBtnLink: { type: String, default: "/about-us" },
    },
    categoriesSection: {
      title: { type: String, default: "أقسامنا المختارة" },
      items: [
        {
          name: { type: String },
          imageUrl: { type: String },
          link: { type: String, default: "/productlist" },
        },
      ],
    },
  },
  { timestamps: true },
);

module.exports = mongoose.model("HomeSettings", homeSettingsSchema);
