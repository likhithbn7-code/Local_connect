const ApiError = require('../utils/ApiError');
const { toSlug } = require('../models/Category');

function validateCreateCategory(body = {}) {
  const errors = [];

  if (typeof body.name !== 'string' || body.name.trim().length < 2 || body.name.trim().length > 60) {
    errors.push('Category name must be between 2 and 60 characters.');
  }

  const slug = toSlug(body.name);
  if (!slug) {
    errors.push('Category name must include letters or numbers.');
  }

  if (body.description !== undefined && (typeof body.description !== 'string' || body.description.trim().length > 300)) {
    errors.push('Description cannot exceed 300 characters.');
  }

  if (body.icon !== undefined && (typeof body.icon !== 'string' || body.icon.trim().length > 60)) {
    errors.push('Icon name cannot exceed 60 characters.');
  }

  if (errors.length > 0) {
    throw new ApiError(400, errors.join(' '));
  }

  return {
    name: body.name.trim(),
    slug,
    description: typeof body.description === 'string' ? body.description.trim() : '',
    icon: typeof body.icon === 'string' && body.icon.trim() ? body.icon.trim() : 'home_repair_service',
  };
}

function validateUpdateCategory(body = {}) {
  const updates = {};
  const errors = [];

  if (body.name !== undefined) {
    if (typeof body.name !== 'string' || body.name.trim().length < 2 || body.name.trim().length > 60) {
      errors.push('Category name must be between 2 and 60 characters.');
    } else {
      const slug = toSlug(body.name);
      if (!slug) {
        errors.push('Category name must include letters or numbers.');
      } else {
        updates.name = body.name.trim();
        updates.slug = slug;
      }
    }
  }

  if (body.description !== undefined) {
    if (typeof body.description !== 'string' || body.description.trim().length > 300) {
      errors.push('Description cannot exceed 300 characters.');
    } else {
      updates.description = body.description.trim();
    }
  }

  if (body.icon !== undefined) {
    if (typeof body.icon !== 'string' || body.icon.trim().length > 60) {
      errors.push('Icon name cannot exceed 60 characters.');
    } else {
      updates.icon = body.icon.trim() || 'home_repair_service';
    }
  }

  if (body.isActive !== undefined) {
    if (typeof body.isActive !== 'boolean') {
      errors.push('isActive must be a boolean.');
    } else {
      updates.isActive = body.isActive;
    }
  }

  if (errors.length > 0) {
    throw new ApiError(400, errors.join(' '));
  }

  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, 'Please provide at least one valid category field to update.');
  }

  return updates;
}

module.exports = {
  validateCreateCategory,
  validateUpdateCategory,
};
