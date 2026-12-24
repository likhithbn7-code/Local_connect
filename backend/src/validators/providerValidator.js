const ApiError = require('../utils/ApiError');

/**
 * Validates query parameters for GET /api/v1/providers/nearby.
 * Both lat and lng must be provided together to enable geospatial radius filtering.
 */
function validateNearbyQuery(query = {}) {
  const hasLat = query.lat !== undefined && query.lat !== '';
  const hasLng = query.lng !== undefined && query.lng !== '';

  if (hasLat !== hasLng) {
    throw new ApiError(400, 'Both lat and lng query parameters are required together for nearby search.');
  }

  let lat = null;
  let lng = null;
  if (hasLat && hasLng) {
    lat = Number(query.lat);
    lng = Number(query.lng);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      throw new ApiError(400, 'lat must be a number between -90 and 90.');
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      throw new ApiError(400, 'lng must be a number between -180 and 180.');
    }
  }

  let radiusKm = 10;
  if (query.radiusKm !== undefined && query.radiusKm !== '') {
    radiusKm = Number(query.radiusKm);
    if (!Number.isFinite(radiusKm) || radiusKm < 1 || radiusKm > 100) {
      throw new ApiError(400, 'radiusKm must be a number between 1 and 100.');
    }
  }

  let minRating = null;
  if (query.minRating !== undefined && query.minRating !== '') {
    minRating = Number(query.minRating);
    if (!Number.isFinite(minRating) || minRating < 0 || minRating > 5) {
      throw new ApiError(400, 'minRating must be a number between 0 and 5.');
    }
  }

  let minPrice = null;
  if (query.minPrice !== undefined && query.minPrice !== '') {
    minPrice = Number(query.minPrice);
    if (!Number.isFinite(minPrice) || minPrice < 0) {
      throw new ApiError(400, 'minPrice must be a non-negative number.');
    }
  }

  let maxPrice = null;
  if (query.maxPrice !== undefined && query.maxPrice !== '') {
    maxPrice = Number(query.maxPrice);
    if (!Number.isFinite(maxPrice) || maxPrice < 0) {
      throw new ApiError(400, 'maxPrice must be a non-negative number.');
    }
  }

  if (minPrice !== null && maxPrice !== null && minPrice > maxPrice) {
    throw new ApiError(400, 'minPrice cannot be greater than maxPrice.');
  }

  const availableOnly = query.availableOnly === 'true';
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(query.limit, 10) || 20));

  const validSorts = ['distance', 'rating', 'price_asc', 'price_desc'];
  const requestedSort = validSorts.includes(query.sort) ? query.sort : null;
  const sortBy = requestedSort || (lat !== null ? 'distance' : 'rating');

  return {
    lat,
    lng,
    radiusKm,
    category: typeof query.category === 'string' ? query.category.trim() : '',
    search: typeof query.search === 'string' ? query.search.trim() : '',
    minRating,
    minPrice,
    maxPrice,
    availableOnly,
    sortBy,
    page,
    limit,
  };
}

module.exports = {
  validateNearbyQuery,
};
