const mongoose = require('mongoose');
const ApiError = require('../utils/ApiError');
const { REQUEST_STATUSES } = require('../models/ServiceRequest');

function validateCreateRequest(body = {}) {
  const errors = [];

  if (!body.service || !mongoose.isValidObjectId(body.service)) {
    errors.push('A valid service ID is required.');
  }

  let scheduledFor = null;
  if (!body.scheduledFor) {
    errors.push('Preferred date and time (scheduledFor) is required.');
  } else {
    scheduledFor = new Date(body.scheduledFor);
    if (Number.isNaN(scheduledFor.getTime())) {
      errors.push('scheduledFor must be a valid date/time.');
    } else if (scheduledFor.getTime() < Date.now() - 5 * 60 * 1000) {
      errors.push('scheduledFor must be in the future.');
    }
  }

  if (typeof body.address !== 'string' || body.address.trim().length < 5 || body.address.trim().length > 300) {
    errors.push('Service address must be between 5 and 300 characters.');
  }

  if (body.notes !== undefined && (typeof body.notes !== 'string' || body.notes.trim().length > 1000)) {
    errors.push('Notes cannot exceed 1000 characters.');
  }

  if (errors.length > 0) {
    throw new ApiError(400, errors.join(' '));
  }

  return {
    service: body.service,
    scheduledFor,
    address: body.address.trim(),
    notes: typeof body.notes === 'string' ? body.notes.trim() : '',
  };
}

function validateStatusUpdate(body = {}) {
  if (!body.status || !REQUEST_STATUSES.includes(body.status)) {
    throw new ApiError(400, `status must be one of: ${REQUEST_STATUSES.join(', ')}.`);
  }

  if (body.note !== undefined && (typeof body.note !== 'string' || body.note.trim().length > 300)) {
    throw new ApiError(400, 'Status note cannot exceed 300 characters.');
  }

  return {
    status: body.status,
    note: typeof body.note === 'string' ? body.note.trim() : '',
  };
}

module.exports = {
  validateCreateRequest,
  validateStatusUpdate,
};
