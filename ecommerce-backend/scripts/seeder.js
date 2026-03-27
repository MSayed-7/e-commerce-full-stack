"use strict";

require("dotenv").config();
const mongoose = require("mongoose");
const Page = require("../models/page.model");
const logger = require("../utils/logger");

const DEFAULT_PAGES = [
  {
    page_slug: "about",
    title: "About Us",
    content:
      "<h1>About Us</h1><p>Welcome to our store. We are committed to delivering quality products with excellent service.</p>",
    is_published: true,
  },
  {
    page_slug: "faq",
    title: "Frequently Asked Questions",
    content:
      "<h1>FAQ</h1><h2>How do I track my order?</h2><p>You can track your order from your account dashboard.</p><h2>What is your return policy?</h2><p>We offer returns within 30 days of delivery.</p>",
    is_published: true,
  },
  {
    page_slug: "contact",
    title: "Contact Us",
    content:
      "<h1>Contact Us</h1><p>Email: support@store.com</p><p>Phone: +1 (555) 000-0000</p><p>Hours: Mon–Fri, 9am–6pm</p>",
    is_published: true,
  },
  {
    page_slug: "privacy-policy",
    title: "Privacy Policy",
    content:
      "<h1>Privacy Policy</h1><p>We respect your privacy and are committed to protecting your personal data.</p>",
    is_published: true,
  },
  {
    page_slug: "terms-of-service",
    title: "Terms of Service",
    content:
      "<h1>Terms of Service</h1><p>By using our platform you agree to these terms.</p>",
    is_published: true,
  },
];

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    logger.info("Connected to MongoDB for seeding.");

    for (const pageData of DEFAULT_PAGES) {
      await Page.findOneAndUpdate(
        { page_slug: pageData.page_slug },
        { $setOnInsert: pageData },
        { upsert: true, new: true },
      );
      logger.info(`✓ Page seeded: ${pageData.page_slug}`);
    }

    logger.info("Seeding complete.");
    process.exit(0);
  } catch (err) {
    logger.error(`Seeding failed: ${err.message}`);
    process.exit(1);
  }
};

seed();
