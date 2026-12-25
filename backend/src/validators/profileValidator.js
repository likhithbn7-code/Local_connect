const ApiError = require('../utils/ApiError');
const { VALID_DAYS } = require('../models/ProviderProfile');

const PHONE_REGEX = /^[+\d\s\-()]{7,20}$/;
const TIME_REGEX = /^([01]\d|2[0-3]):[0-5]\d$/;

function isValidHttpUrl(value) {
  try {
    const parsed = new URL(value);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Validates updates to a user's basic profile.
 * Strictly allowlists editable fields to prevent mass assignment (e.g. changing role/isActive).
 */
function validateUserProfileUpdate(body = {}) {
  const updates = {};
  const errors = [];

  if (body.fullName !== undefined) {
    if (typeof body.fullName !== 'string' || body.fullName.trim().length < 2 || body.fullName.trim().length > 100) {
      errors.push('Full name must be between 2 and 100 characters.');
    } else {
      updates.fullName = body.fullName.trim();
    }
  }

  if (body.phone !== undefined) {
    if (body.phone === '') {
      updates.phone = '';
    } else if (typeof body.phone !== 'string' || !PHONE_REGEX.test(body.phone.trim())) {
      errors.push('Please provide a valid phone number.');
    } else {
      updates.phone = body.phone.trim();
    }
  }

  if (body.avatarUrl !== undefined) {
    if (body.avatarUrl === '') {
      updates.avatarUrl = '';
    } else if (typeof body.avatarUrl !== 'string' || body.avatarUrl.length > 500 || !isValidHttpUrl(body.avatarUrl)) {
      errors.push('Avatar URL must be a valid http(s) URL.');
    } else {
      updates.avatarUrl = body.avatarUrl.trim();
    }
  }

  if (errors.length > 0) {
    throw new ApiError(400, errors.join(' '));
  }

  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, 'Please provide at least one valid profile field to update (fullName, phone, avatarUrl).');
  }

  return updates;
}

/**
 * Validates updates to a provider's business, address, GeoJSON location, and availability.
 */
function validateProviderProfileUpdate(body = {}) {
  const updates = {};
  const errors = [];

  if (body.businessName !== undefined) {
    if (typeof body.businessName !== 'string' || body.businessName.trim().length > 120) {
      errors.push('Business name cannot exceed 120 characters.');
    } else {
      updates.businessName = body.businessName.trim();
    }
  }

  if (body.bio !== undefined) {
    if (typeof body.bio !== 'string' || body.bio.trim().length > 1000) {
      errors.push('Bio cannot exceed 1000 characters.');
    } else {
      updates.bio = body.bio.trim();
    }
  }

  if (body.experienceYears !== undefined) {
    const years = Number(body.experienceYears);
    if (!Number.isFinite(years) || years < 0 || years > 60) {
      errors.push('Experience years must be a number between 0 and 60.');
    } else {
      updates.experienceYears = years;
    }
  }

  if (body.serviceArea !== undefined) {
    if (typeof body.serviceArea !== 'string' || body.serviceArea.trim().length > 150) {
      errors.push('Service area cannot exceed 150 characters.');
    } else {
      updates.serviceArea = body.serviceArea.trim();
    }
  }

  if (body.address !== undefined) {
    if (typeof body.address !== 'object' || body.address === null || Array.isArray(body.address)) {
      errors.push('Address must be an object with street, city, state, and postalCode fields.');
    } else {
      for (const field of ['street', 'city', 'state', 'postalCode']) {
        if (body.address[field] !== undefined) {
          if (typeof body.address[field] !== 'string') {
            errors.push(`Address ${field} must be a string.`);
          } else {
            updates[`address.${field}`] = body.address[field].trim();
          }
        }
      }
    }
  }

  if (body.location !== undefined) {
    const coords = body.location?.coordinates;
    if (
      body.location?.type !== 'Point' ||
      !Array.isArray(coords) ||
      coords.length !== 2 ||
      !coords.every((n) => typeof n === 'number' && Number.isFinite(n))
    ) {
      errors.push('Location must be GeoJSON { type: "Point", coordinates: [longitude, latitude] }.');
    } else {
      const [lng, lat] = coords;
      if (lng < -180 || lng > 180 || lat < -90 || lat > 90) {
        errors.push('Longitude must be between -180 and 180, and latitude between -90 and 90.');
      } else {
        updates.location = {
          type: 'Point',
          coordinates: [lng, lat],
        };
      }
    }
  }

  if (body.availability !== undefined) {
    if (typeof body.availability !== 'object' || body.availability === null || Array.isArray(body.availability)) {
      errors.push('Availability must be an object.');
    } else {
      if (body.availability.isAvailable !== undefined) {
        if (typeof body.availability.isAvailable !== 'boolean') {
          errors.push('availability.isAvailable must be a boolean.');
        } else {
          updates['availability.isAvailable'] = body.availability.isAvailable;
        }
      }

      if (body.availability.workingDays !== undefined) {
        if (
          !Array.isArray(body.availability.workingDays) ||
          !body.availability.workingDays.every((d) => VALID_DAYS.includes(d))
        ) {
          errors.push(`availability.workingDays must contain only: ${VALID_DAYS.join(', ')}.`);
        } else {
          updates['availability.workingDays'] = [...new Set(body.availability.workingDays)];
        }
      }

      if (body.availability.hours !== undefined) {
        const { start, end } = body.availability.hours || {};
        if (start !== undefined) {
          if (typeof start !== 'string' || !TIME_REGEX.test(start)) {
            errors.push('availability.hours.start must be in HH:MM (24-hour) format.');
          } else {
            updates['availability.hours.start'] = start;
          }
        }
        if (end !== undefined) {
          if (typeof end !== 'string' || !TIME_REGEX.test(end)) {
            errors.push('availability.hours.end must be in HH:MM (24-hour) format.');
          } else {
            updates['availability.hours.end'] = end;
          }
        }
      }
    }
  }

  if (errors.length > 0) {
    throw new ApiError(400, errors.join(' '));
  }

  if (Object.keys(updates).length === 0) {
    throw new ApiError(400, 'Please provide at least one valid provider profile field to update.');
  }

  return updates;
}

module.exports = {
  validateUserProfileUpdate,
  validateProviderProfileUpdate,
};
