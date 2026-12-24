const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const { CURRENCIES, PRICE_UNITS } = require('../models/Service');

function normalizeTags(tags) {
  if (!Array.isArray(tags)) return null;
  const cleaned = [...new Set(tags.map((t) => String(t).trim().toLowerCase()).filter(Boolean))];
  if (cleaned.length > 10) return 'TOO_MANY';
  if (cleaned.some((t) => t.length > 30)) return 'TOO_LONG';
  return cleaned;
}

function validateCreateService(body = {}) {
  const errors = [];

  if (!body.category || !mongoose.isValidObjectId(body.category)) {
    errors.push('A valid category ID is required.');
  }

  if (typeof body.title !== 'string' || body.title.trim().length < 3 || body.title.trim().length > 100) {
    errors.push('Service title must be between 3 and 100 characters.');
  }

  if (
    typeof body.description !== 'string' ||
    body.description.trim().length < 10 ||
    body.description.trim().length > 1500
  ) {
    errors.push('Service description must be between 10 and 1500 characters.');
  }

  const price = Number(body.price);
  if (body.price === undefined || !Number.isFinite(price) || price < 0) {
    errors.push('Price must be a non-negative number.');
  }

  const currency = body.currency === undefined ? 'INR' : body.currency;
  if (!CURRENCIES.includes(currency)) {
    errors.push(`Currency must be one of: ${CURRENCIES.join(', ')}.`);
  }

  const priceUnit = body.priceUnit === undefined ? 'per_visit' : body.priceUnit;
  if (!PRICE_UNITS.includes(priceUnit)) {
    errors.push(`Price unit must be one of: ${PRICE_UNITS.join(', ')}.`);
  }

  let durationMinutes = 60;
  if (body.durationMinutes !== undefined) {
    durationMinutes = Number(body.durationMinutes);
    if (!Number.isFinite(durationMinutes) || durationMinutes < 15 || durationMinutes > 1440) {
      errors.push('Duration must be between 15 and 1440 minutes.');
    }
  }

  const isAvailable = body.isAvailable === undefined ? true : body.isAvailable;
  if (typeof isAvailable !== 'boolean') {
    errors.push('isAvailable must be a boolean.');
  }

  let tags = [];
  if (body.tags !== undefined) {
    const normalized = normalizeTags(body.tags);
    if (normalized === null) {
      errors.push('Tags must be an array of strings.');
    } else if (normalized === 'TOO_MANY') {
      errors.push('A service can have at most 10 tags.');
    } else if (normalized === 'TOO_LONG') {
      errors.push('Each tag cannot exceed 30 characters.');
    } else {
      tags = normalized;
    }
  }

  if (errors.length > 0) {
    throw new ApiError(400, errors.join(' '));
  }

  return {
    category: body.category,
    title: body.title.trim(),
    description: body.description.trim(),
    price,
    currency,
    priceUnit,
    durationMinutes,
    isAvailable,
    tags,
  };
}

function validateUpdateService(body = {}) {
  const updates = {};
  const errors = [];

  if (body.category !== undefined) {
    if (!mongoose.isValidObjectId(body.category)) {
      errors.push('A valid category ID is required.');
    } else {
      updates.category = body.category;
    }
  }

  if (body.title !== undefined) {
    if (typeof body.title !== 'string' || body.title.trim().length < 3 || body.title.trim().length > 100) {
      errors.push('Service title must be between 3 and 100 characters.');
    } else {
      updates.title = body.title.trim();
    }
  }

  if (body.description !== undefined) {
    if (
      typeof body.description !== 'string' ||
      body.description.trim().length < 10 ||
      body.description.trim().length > 1500
    ) {
      errors.push('Service description must be between 10 and 1500 characters.');
    } else {
      updates.description = body.description.trim();
    }
  }

  if (body.price !== undefined) {
    const price = Number(body.price);
    if (!Number.isFinite(price) || price < 0) {
      errors.push('Price must be a non-negative number.');
    } else {
      updates.price = price;
    }
  }

  if (body.currency !== undefined) {
    if (!CURRENCIES.includes(body.currency)) {
      errors.push(`Currency must be one of: ${CURRENCIES.join(', ')}.`);
    } else {
      updates.currency = body.currency;
    }
  }

  if (body.priceUnit !== undefined) {
    if (!PRICE_UNITS.includes(body.priceUnit)) {
      errors.push(`Price unit must be one of: ${PRICE_UNITS.join(', ')}.`);
    } else {
      updates.priceUnit = body.priceUnit;
    }
  }

  if (body.durationMinutes !== undefined) {
    const duration = Number(body.durationMinutes);
    if (!Number.isFinite(duration) || duration < 15 || duration > 1440) {
      errors.push('Duration must be between 15 and 1440 minutes.');
    } else {
      updates.durationMinutes = duration;
    }
  }

  if (body.isAvailable !== undefined) {
    if (typeof body.isAvailable !== 'boolean') {
      errors.push('isAvailable must be a boolean.');
    } else {
      updates.isAvailable = body.isAvailable;
    }
  }

  if (body.tags !== undefined) {
    const normalized = normalizeTags(body.tags);
    if (normalized === null) {
      errors.push('Tags must be an array of strings.');
    } else if (normalized === 'TOO_MANY') {
      errors.push('A service can have at most 10 tags.');
    } else if (normalized === 'TOO_LONG') {
      errors.push('Each tag cannot exceed 30 characters.');
    } else {
      updates.tags = normalized;
    }
  }

  if (errors.length > 0) {
    throw new ApiError(400, errors.join(' '));
  }

  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, 'Please provide at least one valid service field to update.');
  }

  return updates;
}

function validateServiceListQuery(query = {}) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 12));

  let minPrice;
  if (query.minPrice !== undefined && query.minPrice !== '') {
    minPrice = Number(query.minPrice);
    if (!Number.isFinite(minPrice) || minPrice < 0) {
      throw new ApiError(400, 'minPrice must be a non-negative number.');
    }
  }

  let maxPrice;
  if (query.maxPrice !== undefined && query.maxPrice !== '') {
    maxPrice = Number(query.maxPrice);
    if (!Number.isFinite(maxPrice) || maxPrice < 0) {
      throw new ApiError(400, 'maxPrice must be a non-negative number.');
    }
  }

  if (minPrice !== undefined && maxPrice !== undefined && minPrice > maxPrice) {
    throw new ApiError(400, 'minPrice cannot be greater than maxPrice.');
  }

  if (query.priceUnit && !PRICE_UNITS.includes(query.priceUnit)) {
    throw new ApiError(400, `priceUnit must be one of: ${PRICE_UNITS.join(', ')}.`);
  }

  if (query.provider && !mongoose.isValidObjectId(query.provider)) {
    throw new ApiError(400, 'Invalid provider ID filter.');
  }

  const sortMap = {
    newest: { createdAt: -1 },
    price_asc: { price: 1 },
    price_desc: { price: -1 },
  };
  const sort = sortMap[query.sort] || sortMap.newest;

  return {
    search: typeof query.search === 'string' ? query.search.trim() : '',
    category: typeof query.category === 'string' ? query.category.trim() : '',
    provider: query.provider || '',
    minPrice,
    maxPrice,
    priceUnit: query.priceUnit || '',
    sort,
    page,
    limit,
  };
}

module.exports = {
  validateCreateService,
  validateUpdateService,
  validateServiceListQuery,
};
