const mongoose = require('mongoose');
const ProviderProfile = require('../models/ProviderProfile');
const Category = require('../models/Category');
const { validateNearbyQuery } = require('../validators/providerValidator');

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * GET /api/v1/providers/nearby (Public)
 * Discovers local service providers using MongoDB $geoNear (2dsphere index)
 * when lat/lng are provided, plus category, price, rating, availability, and keyword filters.
 */
async function findNearbyProviders(req, res) {
  const {
    lat,
    lng,
    radiusKm,
    category,
    search,
    minRating,
    minPrice,
    maxPrice,
    availableOnly,
    sortBy,
    page,
    limit,
  } = validateNearbyQuery(req.query);

  const hasCoords = lat !== null && lng !== null;

  // Build ProviderProfile filter conditions
  const profileMatch = {};
  if (minRating !== null) {
    profileMatch.averageRating = { $gte: minRating };
  }
  if (availableOnly) {
    profileMatch['availability.isAvailable'] = true;
  }

  // Resolve optional category filter by slug or ObjectId
  let categoryId = null;
  if (category) {
    const catQuery = mongoose.isValidObjectId(category)
      ? { _id: category, isActive: true }
      : { slug: category.toLowerCase(), isActive: true };
    const matchedCat = await Category.findOne(catQuery).select('_id');
    if (!matchedCat) {
      return res.status(200).json({
        success: true,
        data: {
          providers: [],
          meta: { hasLocationFilter: hasCoords, radiusKm: hasCoords ? radiusKm : null },
          pagination: { page, limit, total: 0, totalPages: 0 },
        },
      });
    }
    categoryId = matchedCat._id;
  }

  // First stage: $geoNear (must always be stage 0) when coordinates are supplied
  const pipeline = [];
  if (hasCoords) {
    pipeline.push({
      $geoNear: {
        near: { type: 'Point', coordinates: [lng, lat] },
        distanceField: 'distanceMeters',
        maxDistance: radiusKm * 1000,
        spherical: true,
        query: profileMatch,
      },
    });
  } else {
    pipeline.push({ $match: profileMatch });
  }

  // Join owning User record (only active providers, strictly public fields)
  pipeline.push(
    {
      $lookup: {
        from: 'users',
        let: { userId: '$user' },
        pipeline: [
          {
            $match: {
              $expr: { $eq: ['$_id', '$$userId'] },
              role: 'provider',
              isActive: true,
            },
          },
          { $project: { fullName: 1, avatarUrl: 1 } },
        ],
        as: 'userInfo',
      },
    },
    { $unwind: '$userInfo' }
  );

  // Build service match conditions for the provider's active listings
  const serviceMatch = { isAvailable: true };
  if (categoryId) {
    serviceMatch.category = categoryId;
  }
  if (minPrice !== null || maxPrice !== null) {
    serviceMatch.price = {};
    if (minPrice !== null) serviceMatch.price.$gte = minPrice;
    if (maxPrice !== null) serviceMatch.price.$lte = maxPrice;
  }

  pipeline.push({
    $lookup: {
      from: 'services',
      let: { providerId: '$user' },
      pipeline: [
        {
          $match: {
            $expr: { $eq: ['$provider', '$$providerId'] },
            ...serviceMatch,
          },
        },
        {
          $lookup: {
            from: 'categories',
            localField: 'category',
            foreignField: '_id',
            as: 'categoryInfo',
          },
        },
        {
          $addFields: {
            category: { $arrayElemAt: ['$categoryInfo', 0] },
          },
        },
        {
          $project: {
            title: 1,
            price: 1,
            currency: 1,
            priceUnit: 1,
            durationMinutes: 1,
            tags: 1,
            'category._id': 1,
            'category.name': 1,
            'category.slug': 1,
            'category.icon': 1,
          },
        },
        { $sort: { price: 1 } },
      ],
      as: 'services',
    },
  });

  // Require at least one matching service when category or price filters are applied
  if (categoryId || minPrice !== null || maxPrice !== null) {
    pipeline.push({
      $match: { 'services.0': { $exists: true } },
    });
  }

  // Safe keyword search across business, provider name, area, and service titles/tags
  if (search) {
    const safeRegex = new RegExp(escapeRegex(search), 'i');
    pipeline.push({
      $match: {
        $or: [
          { businessName: safeRegex },
          { bio: safeRegex },
          { serviceArea: safeRegex },
          { 'userInfo.fullName': safeRegex },
          { 'services.title': safeRegex },
          { 'services.tags': safeRegex },
        ],
      },
    });
  }

  // Compute readable distanceKm, startingPrice, and sorting helper
  pipeline.push({
    $addFields: {
      distanceKm: hasCoords
        ? { $round: [{ $divide: ['$distanceMeters', 1000] }, 2] }
        : null,
      startingPrice: { $min: '$services.price' },
      serviceCount: { $size: '$services' },
      hasPrice: { $cond: [{ $gt: [{ $size: '$services' }, 0] }, 0, 1] },
    },
  });

  let sortStage;
  if (sortBy === 'distance' && hasCoords) {
    sortStage = { distanceMeters: 1, averageRating: -1 };
  } else if (sortBy === 'price_asc') {
    sortStage = { hasPrice: 1, startingPrice: 1, averageRating: -1 };
  } else if (sortBy === 'price_desc') {
    sortStage = { hasPrice: 1, startingPrice: -1, averageRating: -1 };
  } else {
    sortStage = { averageRating: -1, totalReviews: -1, createdAt: -1 };
  }
  pipeline.push({ $sort: sortStage });

  const skip = (page - 1) * limit;

  // Fetch total count and paginated slice in one Atlas round-trip
  pipeline.push({
    $facet: {
      metadata: [{ $count: 'total' }],
      items: [
        { $skip: skip },
        { $limit: limit },
        {
          $project: {
            _id: 1,
            userId: '$user',
            fullName: '$userInfo.fullName',
            avatarUrl: '$userInfo.avatarUrl',
            businessName: 1,
            bio: 1,
            experienceYears: 1,
            serviceArea: 1,
            address: {
              city: '$address.city',
              state: '$address.state',
            },
            location: 1,
            distanceKm: 1,
            availability: 1,
            verificationStatus: 1,
            averageRating: 1,
            totalReviews: 1,
            startingPrice: 1,
            serviceCount: 1,
            services: { $slice: ['$services', 5] },
          },
        },
      ],
    },
  });

  const [result] = await ProviderProfile.aggregate(pipeline);
  const total = result?.metadata?.[0]?.total || 0;
  const providers = result?.items || [];

  res.status(200).json({
    success: true,
    data: {
      providers,
      meta: {
        hasLocationFilter: hasCoords,
        center: hasCoords ? { lat, lng } : null,
        radiusKm: hasCoords ? radiusKm : null,
        sortBy,
      },
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    },
  });
}

module.exports = {
  findNearbyProviders,
};
