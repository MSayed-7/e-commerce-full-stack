"use strict";

const HomeSettings = require("../models/homeSettings.model");
const { sendSuccess } = require("../utils/response");

const getHomeSettings = async (req, res, next) => {
  try {
    let settings = await HomeSettings.findOne();
    if (!settings) settings = await HomeSettings.create({});
    return sendSuccess(res, 200, "Home settings retrieved.", settings);
  } catch (error) {
    next(error);
  }
};

const updateHomeSettings = async (req, res, next) => {
  try {
    const updates = req.body || {};
    const files = req.files || [];

    if (typeof updates.hero === "string")
      updates.hero = JSON.parse(updates.hero);
    if (typeof updates.categoriesSection === "string")
      updates.categoriesSection = JSON.parse(updates.categoriesSection);

    let settings = await HomeSettings.findOne();
    if (!settings) settings = new HomeSettings();

    if (updates.hero) {
      settings.hero = { ...settings.hero, ...updates.hero };
    }

    if (updates.categoriesSection) {
      settings.categoriesSection = updates.categoriesSection;
    }

    files.forEach((file) => {
      if (file.fieldname === "heroBackgroundImage") {
        settings.hero.backgroundImage = file.path.replace(/\\/g, "/"); 
      } else if (file.fieldname.startsWith("categoryImage_")) {
        const index = parseInt(file.fieldname.split("_")[1]);
        if (
          settings.categoriesSection &&
          settings.categoriesSection.items[index]
        ) {
          settings.categoriesSection.items[index].imageUrl = file.path.replace(
            /\\/g,
            "/",
          );
        }
      }
    });

    await settings.save();
    return sendSuccess(res, 200, "Updated successfully", settings);
  } catch (error) {
    console.error("Save Error:", error);
    next(error);
  }
};

module.exports = { getHomeSettings, updateHomeSettings };
