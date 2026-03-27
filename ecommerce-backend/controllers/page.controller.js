'use strict';

const Page = require('../models/page.model');
const { ALLOWED_SLUGS } = require('../models/page.model');
const { sendSuccess, sendError } = require('../utils/response');


const getAllPages = async (req, res, next) => {
  try {
    const filter = req.user?.role === 'admin' ? {} : { is_published: true };
    const pages = await Page.find(filter)
      .populate('updated_by', 'name')
      .sort({ page_slug: 1 });
    return sendSuccess(res, 200, 'Pages retrieved.', pages);
  } catch (error) {
    next(error);
  }
};


const getPageBySlug = async (req, res, next) => {
  try {
    const filter = { page_slug: req.params.slug };
    if (req.user?.role !== 'admin') filter.is_published = true;

    const page = await Page.findOne(filter).populate('updated_by', 'name');
    if (!page) return sendError(res, 404, `Page "${req.params.slug}" not found.`);

    return sendSuccess(res, 200, 'Page retrieved.', page);
  } catch (error) {
    next(error);
  }
};


const createPage = async (req, res, next) => {
  try {
    const { page_slug, title, content, is_published } = req.body;

    const existing = await Page.findOne({ page_slug });
    if (existing) {
      return sendError(res, 409, `Page with slug "${page_slug}" already exists. Use PUT to update.`);
    }

    const page = await Page.create({
      page_slug,
      title,
      content,
      is_published: is_published !== undefined ? is_published : true,
      updated_by: req.user._id,
    });

    return sendSuccess(res, 201, 'Page created.', page);
  } catch (error) {
    next(error);
  }
};


const updatePage = async (req, res, next) => {
  try {
    const { title, content, is_published } = req.body;

    const updates = { updated_by: req.user._id };
    if (title       !== undefined) updates.title        = title;
    if (content     !== undefined) updates.content      = content;
    if (is_published !== undefined) updates.is_published = is_published;

    const page = await Page.findOneAndUpdate(
      { page_slug: req.params.slug },
      { $set: updates },
      { new: true, runValidators: true, upsert: false }
    ).populate('updated_by', 'name');

    if (!page) return sendError(res, 404, `Page "${req.params.slug}" not found.`);

    return sendSuccess(res, 200, 'Page updated.', page);
  } catch (error) {
    next(error);
  }
};


const deletePage = async (req, res, next) => {
  try {
    const page = await Page.findOneAndDelete({ page_slug: req.params.slug });
    if (!page) return sendError(res, 404, `Page "${req.params.slug}" not found.`);
    return sendSuccess(res, 200, 'Page deleted.');
  } catch (error) {
    next(error);
  }
};


const getAllowedSlugs = async (req, res, next) => {
  try {
    return sendSuccess(res, 200, 'Allowed page slugs.', { slugs: ALLOWED_SLUGS });
  } catch (error) {
    next(error);
  }
};

module.exports = { getAllPages, getPageBySlug, createPage, updatePage, deletePage, getAllowedSlugs };
