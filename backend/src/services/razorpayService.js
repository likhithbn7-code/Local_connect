const crypto = require('crypto');
const Razorpay = require('razorpay');
const { razorpayKeyId, razorpayKeySecret } = require('../config/env');
const ApiError = require('../utils/ApiError');

function isRazorpayConfigured() {
  const validId =
    Boolean(razorpayKeyId) && !razorpayKeyId.includes('replace_with_your_key_id');
  const validSecret =
    Boolean(razorpayKeySecret) && !razorpayKeySecret.includes('replace_with_your_key_secret');
  return validId && validSecret;
}

function getClient() {
  if (!isRazorpayConfigured()) {
    throw new ApiError(
      503,
      'Razorpay test keys are not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to backend/.env.'
    );
  }
  return new Razorpay({
    key_id: razorpayKeyId,
    key_secret: razorpayKeySecret,
  });
}

async function createOrder({ amountPaise, currency = 'INR', receipt, notes = {} }) {
  const client = getClient();
  return client.orders.create({
    amount: amountPaise,
    currency,
    receipt,
    notes,
  });
}

/**
 * Verifies Razorpay's HMAC-SHA256 payment signature using constant-time comparison
 * to prevent forged payment confirmations and timing attacks.
 */
function verifyPaymentSignature({ orderId, paymentId, signature, secret = razorpayKeySecret }) {
  if (!orderId || !paymentId || !signature || !secret) return false;

  const expectedHex = crypto
    .createHmac('sha256', secret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');

  const expectedBuf = Buffer.from(expectedHex, 'utf8');
  const receivedBuf = Buffer.from(String(signature), 'utf8');

  if (expectedBuf.length !== receivedBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, receivedBuf);
}

module.exports = {
  isRazorpayConfigured,
  createOrder,
  verifyPaymentSignature,
};
