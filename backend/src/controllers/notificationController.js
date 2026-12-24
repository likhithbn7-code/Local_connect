const mongoose = require('mongoose');
const Notification = require('../models/Notification');
const ApiError = require('../utils/ApiError');

/**
 * GET /api/v1/notifications (Authenticated)
 * Returns the logged-in user's notifications and unread count.
 */
async function listMyNotifications(req, res) {
  const filter = { recipient: req.user._id };
  if (req.query.unreadOnly === 'true') {
    filter.isRead = false;
  }

  const page = Math.max(1, parseInt(req.query.page, 10) || 1);
  const limit = Math.min(50, Math.max(1, parseInt(req.query.limit, 10) || 20));
  const skip = (page - 1) * limit;

  const [notifications, total, unreadCount] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
    Notification.countDocuments(filter),
    Notification.countDocuments({ recipient: req.user._id, isRead: false }),
  ]);

  res.status(200).json({
    success: true,
    data: {
      notifications,
      unreadCount,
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
 * PATCH /api/v1/notifications/read-all (Authenticated)
 * Marks all unread notifications belonging to the user as read.
 */
async function markAllRead(req, res) {
  const result = await Notification.updateMany(
    { recipient: req.user._id, isRead: false },
    { $set: { isRead: true } }
  );

  res.status(200).json({
    success: true,
    message: 'All notifications marked as read.',
    data: { modifiedCount: result.modifiedCount },
  });
}

/**
 * PATCH /api/v1/notifications/:id/read (Authenticated owner)
 * Marks a single notification as read.
 */
async function markOneRead(req, res) {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid notification ID.');
  }

  const notification = await Notification.findById(id);
  if (!notification) {
    throw new ApiError(404, 'Notification not found.');
  }

  if (!notification.recipient.equals(req.user._id)) {
    throw new ApiError(403, 'You do not have permission to update this notification.');
  }

  notification.isRead = true;
  await notification.save();

  res.status(200).json({
    success: true,
    data: { notification },
  });
}

module.exports = {
  listMyNotifications,
  markAllRead,
  markOneRead,
};
