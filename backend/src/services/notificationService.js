const Notification = require('../models/Notification');

/**
 * Reusable helper to record an in-app notification for a user.
 * Logs and swallows failures so secondary notification errors never break
 * core actions like bookings, reviews, or payments.
 */
async function createNotification({ recipient, type, title, message, relatedId = null, link = '' }) {
  if (!recipient || !title || !message) return null;
  try {
    return await Notification.create({
      recipient,
      type,
      title,
      message,
      relatedId,
      link,
    });
  } catch (err) {
    console.error('[NOTIFICATION] Failed to create notification:', err.message);
    return null;
  }
}

module.exports = {
  createNotification,
};
