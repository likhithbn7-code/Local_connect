const mongoose = require('mongoose');
const Service = require('../models/Service');
const Category = require('../models/Category');
const ProviderProfile = require('../models/ProviderProfile');
const ApiError = require('../utils/ApiError');
const {
  validateCreateService,
  validateUpdateService,
  validateServiceListQuery,
} = require('../validators/serviceValidator');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * GET /api/v1/services (Public)
 * Browse, search, filter, sort, and paginate available service listings.
 */
async function listServices(req, res) {
  const { search, category, provider, minPrice, maxPrice, priceUnit, sort, page, limit } =
    validateServiceListQuery(req.query);

  const filter = { isAvailable: true };

  if (category) {
    const categoryQuery = mongoose.isValidObjectId(category)
      ? { _id: category, isActive: true }
      : { slug: category.toLowerCase(), isActive: true };
    const matchedCategory = await Category.findOne(categoryQuery).select('_id');

    if (!matchedCategory) {
      return res.status(200).json({
        success: true,
        data: {
          services: [],
          pagination: { page, limit, total: 0, totalPages: 0 },
        },
      });
    }
    filter.category = matchedCategory._id;
  }

  if (provider) {
    filter.provider = provider;
  }

  if (priceUnit) {
    filter.priceUnit = priceUnit;
  }

  if (minPrice !== undefined || maxPrice !== undefined) {
    filter.price = {};
    if (minPrice !== undefined) filter.price.$gte = minPrice;
    if (maxPrice !== undefined) filter.price.$lte = maxPrice;
  }

  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    filter.$or = [{ title: safeRegex }, { description: safeRegex }, { tags: safeRegex }];
  }

  const skip = (page - 1) * limit;

  const [services, total] = await Promise.all([
    Service.find(filter)
      .populate('category', 'name slug icon')
      .populate('provider', 'fullName avatarUrl')
      .sort(sort)
      .skip(skip)
      .limit(limit),
    Service.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      services,
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
}

/**
 * GET /api/v1/services/mine (Provider only)
 * Returns all service listings belonging to the authenticated provider (including paused ones).
 */
async function listMyServices(req, res) {
  const services = await Service.find({ provider: req.user._id })
    .populate('category', 'name slug icon isActive')
    .sort({ createdAt: -1 });

  res.status(200).json({
    success: true,
    data: {
      count: services.length,
      services,
    },
  });
}

/**
 * GET /api/v1/services/:id (Public)
 * Returns full details of a single service listing plus public provider profile summary.
 */
async function getServiceById(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid service ID.');
  }

  const service = await Service.findById(id)
    .populate('category', 'name slug icon')
    .populate('provider', 'fullName avatarUrl');

  if (!service) {
    throw new ApiError(404, 'Service listing not found.');
  }

  const providerProfile = service.provider
    ? await ProviderProfile.findOne({ user: service.provider._id }).select(
        'businessName serviceArea experienceYears availability averageRating totalReviews verificationStatus location'
      )
    : null;

  res.status(200).json({
    success: true,
    data: {
      service,
      providerProfile,
    },
  });
}

/**
 * POST /api/v1/services (Provider only)
 * Creates a new service listing under an active category.
 */
async function createService(req, res) {
  const data = validateCreateService(req.body);

  const category = await Category.findOne({ _id: data.category, isActive: true });
  if (!category) {
    throw new ApiError(404, 'Selected service category does not exist or is inactive.');
  }

  const service = await Service.create({
    ...data,
    provider: req.user._id,
  });

  await service.populate([
    { path: 'category', select: 'name slug icon' },
    { path: 'provider', select: 'fullName avatarUrl' },
  ]);

  res.status(201).json({
    success: true,
    message: 'Service listing created successfully.',
    data: { service },
  });
}

/**
 * PATCH /api/v1/services/:id (Provider owner only)
 * Updates a provider's own service listing (title, description, price, availability, etc.).
 */
async function updateService(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid service ID.');
  }

  const service = await Service.findById(id);
  if (!service) {
    throw new ApiError(404, 'Service listing not found.');
  }

  if (!service.provider.equals(req.user._id)) {
    throw new ApiError(403, 'You can only update your own service listings.');
  }

  const updates = validateUpdateService(req.body);

  if (updates.category) {
    const category = await Category.findOne({ _id: updates.category, isActive: true });
    if (!category) {
      throw new ApiError(404, 'Selected service category does not exist or is inactive.');
    }
  }

  Object.assign(service, updates);
  await service.save();

  await service.populate([
    { path: 'category', select: 'name slug icon' },
    { path: 'provider', select: 'fullName avatarUrl' },
  ]);

  res.status(200).json({
    success: true,
    message: 'Service listing updated successfully.',
    data: { service },
  });
}

/**
 * DELETE /api/v1/services/:id (Provider owner or Admin)
 * Permanently deletes a service listing.
 */
async function deleteService(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid service ID.');
  }

  const service = await Service.findById(id);
  if (!service) {
    throw new ApiError(404, 'Service listing not found.');
  }

  const isOwner = service.provider.equals(req.user._id);
  const isAdmin = req.user.role === 'admin';
  if (!isOwner && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to delete this service listing.');
  }

  await service.deleteOne();

  res.status(200).json({
    success: true,
    message: 'Service listing deleted successfully.',
  });
}

module.exports = {
  listServices,
  listMyServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
};
