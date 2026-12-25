const mongoose = require('mongoose');
const ServiceRequest = require('../models/ServiceRequest');
const Service = require('../models/Service');
const User = require('../models/User');
const ApiError = require('../utils/ApiError');
const { createNotification } = require('../services/notificationService');
const {
  validateCreateRequest,
  validateStatusUpdate,
} = require('../validators/requestValidator');

// Strict role-based state machine controlling valid lifecycle transitions
const ALLOWED_TRANSITIONS = {
  pending: {
    provider: ['accepted', 'rejected'],
    customer: ['cancelled'],
  },
  accepted: {
    provider: ['in_progress', 'completed', 'cancelled'],
    customer: ['cancelled'],
  },
  in_progress: {
    provider: ['completed'],
    customer: [],
  },
  rejected: { provider: [], customer: [] },
  completed: { provider: [], customer: [] },
  cancelled: { provider: [], customer: [] },
};

const POPULATE_FIELDS = [
  { path: 'customer', select: 'fullName phone avatarUrl' },
  { path: 'provider', select: 'fullName phone avatarUrl' },
  {
    path: 'service',
    select: 'title price currency priceUnit category isAvailable',
    populate: { path: 'category', select: 'name slug icon' },
  },
  { path: 'statusHistory.changedBy', select: 'fullName role' },
];

/**
 * POST /api/v1/requests (Customer only)
 * Creates a new service booking request for an active service listing.
 */
async function createRequest(req, res) {
  const data = validateCreateRequest(req.body);

  const service = await Service.findById(data.service);
  if (!service || !service.isAvailable) {
    throw new ApiError(404, 'Selected service is unavailable or does not exist.');
  }

  if (service.provider.equals(req.user._id)) {
    throw new ApiError(400, 'You cannot request your own service.');
  }

  const providerUser = await User.findOne({
    _id: service.provider,
    role: 'provider',
    isActive: true,
  });
  if (!providerUser) {
    throw new ApiError(404, 'This service provider is currently unavailable.');
  }

  const requestDoc = await ServiceRequest.create({
    customer: req.user._id,
    provider: service.provider,
    service: service._id,
    serviceSnapshot: {
      title: service.title,
      price: service.price,
      currency: service.currency,
      priceUnit: service.priceUnit,
    },
    scheduledFor: data.scheduledFor,
    address: data.address,
    notes: data.notes,
    status: 'pending',
    statusHistory: [
      {
        status: 'pending',
        changedBy: req.user._id,
        note: 'Service request submitted.',
      },
    ],
  });

  await requestDoc.populate(POPULATE_FIELDS);

  await createNotification({
    recipient: service.provider,
    type: 'request_created',
    title: 'New service request received',
    message: `${req.user.fullName} requested "${service.title}".`,
    relatedId: requestDoc._id,
    link: '/requests',
  });

  res.status(201).json({
    success: true,
    message: 'Service request submitted successfully.',
    data: { request: requestDoc },
  });
}

/**
 * GET /api/v1/requests/mine (Customer or Provider)
 * Lists requests belonging to the logged-in user (customer placed / provider received).
 */
async function listMyRequests(req, res) {
  const filter =
    req.user.role === 'provider'
      ? { provider: req.user._id }
      : { customer: req.user._id };

  if (req.query.status) {
    const allowedStatuses = Object.keys(ALLOWED_TRANSITIONS);
    if (!allowedStatuses.includes(req.query.status)) {
      throw new ApiError(400, `status filter must be one of: ${allowedStatuses.join(', ')}.`);
    }
    filter.status = req.query.status;
  }

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const [requests, total] = await Promise.all([
    ServiceRequest.find(filter)
      .populate(POPULATE_FIELDS)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit),
    ServiceRequest.countDocuments(filter),
  ]);

  res.status(200).json({
    success: true,
    data: {
      requests,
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
 * GET /api/v1/requests/:id (Participant or Admin)
 * Returns full details and status history timeline for one request.
 */
async function getRequestById(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid request ID.');
  }

  const requestDoc = await ServiceRequest.findById(id).populate(POPULATE_FIELDS);
  if (!requestDoc) {
    throw new ApiError(404, 'Service request not found.');
  }

  const isCustomer = requestDoc.customer?._id.equals(req.user._id);
  const isProvider = requestDoc.provider?._id.equals(req.user._id);
  const isAdmin = req.user.role === 'admin';

  if (!isCustomer && !isProvider && !isAdmin) {
    throw new ApiError(403, 'You do not have permission to view this service request.');
  }

  res.status(200).json({
    success: true,
    data: { request: requestDoc },
  });
}

/**
 * PATCH /api/v1/requests/:id/status (Customer or Provider participant)
 * Advances a request along the allowed role-based state machine and records history.
 */
async function updateRequestStatus(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid request ID.');
  }

  const { status: nextStatus, note } = validateStatusUpdate(req.body);

  const requestDoc = await ServiceRequest.findById(id);
  if (!requestDoc) {
    throw new ApiError(404, 'Service request not found.');
  }

  const isCustomer = requestDoc.customer.equals(req.user._id);
  const isProvider = requestDoc.provider.equals(req.user._id);

  if (!isCustomer && !isProvider) {
    throw new ApiError(403, 'You do not have permission to update this service request.');
  }

  const actorRole = isProvider ? 'provider' : 'customer';
  const allowedNext = ALLOWED_TRANSITIONS[requestDoc.status]?.[actorRole] || [];

  if (!allowedNext.includes(nextStatus)) {
    throw new ApiError(
      409,
      `Cannot change request status from "${requestDoc.status}" to "${nextStatus}" as ${actorRole}.`
    );
  }

  requestDoc.status = nextStatus;
  requestDoc.statusHistory.push({
    status: nextStatus,
    changedBy: req.user._id,
    note: note || `Status updated to ${nextStatus.replace('_', ' ')}.`,
  });

  await requestDoc.save();
  await requestDoc.populate(POPULATE_FIELDS);

  const recipientId = isProvider ? requestDoc.customer._id : requestDoc.provider._id;
  await createNotification({
    recipient: recipientId,
    type: 'request_status',
    title: `Request ${nextStatus.replace('_', ' ')}`,
    message: `"${requestDoc.serviceSnapshot.title}" was marked ${nextStatus.replace('_', ' ')} by ${req.user.fullName}.`,
    relatedId: requestDoc._id,
    link: '/requests',
  });

  res.status(200).json({
    success: true,
    message: `Request marked as ${nextStatus.replace('_', ' ')}.`,
    data: { request: requestDoc },
  });
}

module.exports = {
  createRequest,
  listMyRequests,
  getRequestById,
  updateRequestStatus,
};
