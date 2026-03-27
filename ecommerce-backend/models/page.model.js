'use strict';

const mongoose = require('mongoose');

const ALLOWED_SLUGS = ['about', 'faq', 'contact', 'privacy-policy', 'terms-of-service'];

const pageSchema = new mongoose.Schema(
  {
    page_slug: {
      type: String,
      required: [true, 'page_slug is required'],
      unique: true,
      lowercase: true,
      trim: true,
      enum: {
        values: ALLOWED_SLUGS,
        message: `page_slug must be one of: ${ALLOWED_SLUGS.join(', ')}`,
      },
    },
    title: {
      type: String,
      required: [true, 'title is required'],
      trim: true,
      maxlength: [200, 'Title cannot exceed 200 characters'],
    },
    content: {
      type: String,
      required: [true, 'content is required'],
      trim: true,
    },
    is_published: {
      type: Boolean,
      default: true,
    },
    updated_by: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      default: null,
    },
  },
  {
    timestamps: { createdAt: 'created_at', updatedAt: 'updated_at' },
    toJSON: { virtuals: true },
    toObject: { virtuals: true },
  }
);




module.exports = mongoose.model('Page', pageSchema);
module.exports.ALLOWED_SLUGS = ALLOWED_SLUGS;
