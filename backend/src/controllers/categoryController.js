const mongoose = require('mongoose');
const Category = require('../models/Category');
const ApiError = require('../utils/ApiError');
const {
  validateCreateCategory,
  validateUpdateCategory,
} = require('../validators/categoryValidator');

/**
 * GET /api/v1/categories (Public)
 * Returns all active service categories sorted alphabetically.
 */
async function listCategories(req, res) {
  const categories = await Category.find({ isActive: true }).sort({ name: 1 });

  res.status(200).json({
    success: true,
    data: {
      count: categories.length,
      categories,
    },
  });
}

/**
 * GET /api/v1/categories/:idOrSlug (Public)
 * Fetch a single active category by its MongoDB ObjectId or URL slug.
 */
async function getCategory(req, res) {
  const { idOrSlug } = req.params;
  const query = mongoose.isValidObjectId(idOrSlug)
    ? { _id: idOrSlug, isActive: true }
    : { slug: idOrSlug.toLowerCase(), isActive: true };

  const category = await Category.findOne(query);
  if (!category) {
    throw new ApiError(404, 'Service category not found.');
  }

  res.status(200).json({
    success: true,
    data: { category },
  });
}

/**
 * POST /api/v1/categories (Admin only)
 * Creates a new service category.
 */
async function createCategory(req, res) {
  const data = validateCreateCategory(req.body);

  const existing = await Category.findOne({ slug: data.slug });
  if (existing) {
    throw new ApiError(409, `A category named "${existing.name}" already exists.`);
  }

  const category = await Category.create({
    ...data,
    createdBy: req.user._id,
  });

  res.status(201).json({
    success: true,
    message: 'Category created successfully.',
    data: { category },
  });
}

/**
 * PATCH /api/v1/categories/:id (Admin only)
 * Updates an existing category.
 */
async function updateCategory(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid category ID.');
  }

  const updates = validateUpdateCategory(req.body);

  if (updates.slug) {
    const duplicate = await Category.findOne({ slug: updates.slug, _id: { $ne: id } });
    if (duplicate) {
      throw new ApiError(409, `A category named "${duplicate.name}" already exists.`);
    }
  }

  const category = await Category.findByIdAndUpdate(
    id,
    { $set: updates },
    { returnDocument: 'after', runValidators: true }
  );

  if (!category) {
    throw new ApiError(404, 'Service category not found.');
  }

  res.status(200).json({
    success: true,
    message: 'Category updated successfully.',
    data: { category },
  });
}

/**
 * DELETE /api/v1/categories/:id (Admin only)
 * Soft-deactivates a category so historical service listings stay intact.
 */
async function deactivateCategory(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid category ID.');
  }

  const category = await Category.findByIdAndUpdate(
    id,
    { $set: { isActive: false } },
    { returnDocument: 'after' }
  );

  if (!category) {
    throw new ApiError(404, 'Service category not found.');
  }

  res.status(200).json({
    success: true,
    message: 'Category deactivated successfully.',
    data: { category },
  });
}

module.exports = {
  listCategories,
  getCategory,
  createCategory,
  updateCategory,
  deactivateCategory,
};
