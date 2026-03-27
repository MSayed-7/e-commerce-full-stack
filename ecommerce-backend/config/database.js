"use strict";

const mongoose = require("mongoose");
const logger = require("../utils/logger");

const connectDB = async () => {
  const uri = process.env.MONGO_URI;

  if (!uri) {
    throw new Error("MONGO_URI is not defined in environment variables.");
  }

  const options = {
    autoIndex: process.env.NODE_ENV !== "production",
  };

  try {
    const conn = await mongoose.connect(uri, options);
    logger.info(
      `MongoDB connected: ${conn.connection.host} / ${conn.connection.name}`,
    );
  } catch (error) {
    logger.error(`MongoDB connection error: ${error.message}`);
    throw error;
  }

  mongoose.connection.on("disconnected", () => {
    logger.warn("MongoDB disconnected.");
  });

  mongoose.connection.on("error", (err) => {
    logger.error(`MongoDB runtime error: ${err.message}`);
  });
};

module.exports = connectDB;
