const mongoose = require('mongoose');
const Payment = require('../models/Payment');
const ServiceRequest = require('../models/ServiceRequest');
const { razorpayKeyId } = require('../config/env');
const {
  isRazorpayConfigured,
  createOrder,
  verifyPaymentSignature,
} = require('../services/razorpayService');
const { createNotification } = require('../services/notificationService');
const ApiError = require('../utils/ApiError');

const PAYABLE_REQUEST_STATUSES = ['accepted', 'in_progress', 'completed'];

/**
 * GET /api/v1/payments/config (Authenticated)
 * Returns whether Razorpay is configured and the public key_id for Checkout.
 * Never exposes RAZORPAY_KEY_SECRET.
 */
function getPaymentConfig(req, res) {
  const configured = isRazorpayConfigured();
  res.status(200).json({
    success: true,
    data: {
      gateway: 'razorpay',
      configured,
      keyId: configured ? razorpayKeyId : null,
    },
  });
}

/**
 * POST /api/v1/payments/order (Customer only)
 * Creates a Razorpay order on the server using the locked serviceSnapshot price.
 */
async function createPaymentOrder(req, res) {
  const { requestId } = req.body || {};

  if (!requestId || !mongoose.isValidObjectId(requestId)) {
    throw new ApiError(400, 'A valid requestId is required.');
  }

  const serviceRequest = await ServiceRequest.findById(requestId);
  if (!serviceRequest) {
    throw new ApiError(404, 'Service request not found.');
  }

  if (!serviceRequest.customer.equals(req.user._id)) {
    throw new ApiError(403, 'You can only pay for your own service requests.');
  }

  if (!PAYABLE_REQUEST_STATUSES.includes(serviceRequest.status)) {
    throw new ApiError(
      409,
      'Payment is only available after the provider accepts your request.'
    );
  }

  if (serviceRequest.paymentStatus === 'paid') {
    throw new ApiError(409, 'This service request has already been paid.');
  }

  const amount = Number(serviceRequest.serviceSnapshot.price);
  const amountPaise = Math.round(amount * 100);
  if (!Number.isFinite(amountPaise) || amountPaise < 100) {
    throw new ApiError(400, 'Minimum payable amount for Razorpay is ₹1.00 (100 paise).');
  }

  const currency = serviceRequest.serviceSnapshot.currency || 'INR';
  const order = await createOrder({
    amountPaise,
    currency,
    receipt: `lc_${String(serviceRequest._id).slice(-16)}`,
    notes: {
      requestId: String(serviceRequest._id),
      customerId: String(req.user._id),
      providerId: String(serviceRequest.provider),
    },
  });

  const payment = await Payment.create({
    request: serviceRequest._id,
    customer: req.user._id,
    provider: serviceRequest.provider,
    amount,
    amountPaise,
    currency,
    razorpayOrderId: order.id,
    status: 'created',
  });

  res.status(201).json({
    success: true,
    message: 'Payment order created.',
    data: {
      keyId: razorpayKeyId,
      order: {
        id: order.id,
        amount: order.amount,
        currency: order.currency,
      },
      payment,
    },
  });
}

/**
 * POST /api/v1/payments/verify (Customer only)
 * Verifies the Razorpay HMAC-SHA256 signature and records payment completion.
 */
async function verifyPayment(req, res) {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body || {};

  if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
    throw new ApiError(
      400,
      'razorpay_order_id, razorpay_payment_id, and razorpay_signature are required.'
    );
  }

  if (!isRazorpayConfigured()) {
    throw new ApiError(
      503,
      'Razorpay test keys are not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to backend/.env.'
    );
  }

  const payment = await Payment.findOne({ razorpayOrderId: razorpay_order_id });
  if (!payment) {
    throw new ApiError(404, 'Payment order not found.');
  }

  if (!payment.customer.equals(req.user._id)) {
    throw new ApiError(403, 'You do not have permission to verify this payment.');
  }

  if (payment.status === 'paid') {
    return res.status(200).json({
      success: true,
      message: 'Payment already verified.',
      data: { payment },
    });
  }

  const isValid = verifyPaymentSignature({
    orderId: razorpay_order_id,
    paymentId: razorpay_payment_id,
    signature: razorpay_signature,
  });

  if (!isValid) {
    payment.status = 'failed';
    await payment.save();
    throw new ApiError(400, 'Payment signature verification failed. Please contact support.');
  }

  payment.razorpayPaymentId = razorpay_payment_id;
  payment.razorpaySignature = razorpay_signature;
  payment.status = 'paid';
  payment.paidAt = new Date();
  await payment.save();

  const serviceRequest = await ServiceRequest.findByIdAndUpdate(
    payment.request,
    { $set: { paymentStatus: 'paid' } },
    { returnDocument: 'after' }
  );

  const serviceTitle = serviceRequest?.serviceSnapshot?.title || 'your service';
  await Promise.all([
    createNotification({
      recipient: payment.provider,
      type: 'payment_update',
      title: `Payment received: ₹${payment.amount.toLocaleString()}`,
      message: `${req.user.fullName} completed payment for "${serviceTitle}".`,
      relatedId: payment._id,
      link: '/payments',
    }),
    createNotification({
      recipient: payment.customer,
      type: 'payment_update',
      title: `Payment confirmed: ₹${payment.amount.toLocaleString()}`,
      message: `Your payment for "${serviceTitle}" was verified successfully.`,
      relatedId: payment._id,
      link: '/payments',
    }),
  ]);

  res.status(200).json({
    success: true,
    message: 'Payment verified and recorded successfully.',
    data: { payment },
  });
}

/**
 * GET /api/v1/payments/mine (Customer or Provider)
 * Returns payment receipts for the authenticated user.
 */
async function listMyPayments(req, res) {
  const filter =
    req.user.role === 'provider'
      ? { provider: req.user._id }
      : { customer: req.user._id };

  const payments = await Payment.find(filter)
    .populate('customer', 'fullName')
    .populate('provider', 'fullName')
    .populate('request', 'serviceSnapshot status scheduledFor')
    .sort({ createdAt: -1 })
    .limit(50);

  res.status(200).json({
    success: true,
    data: {
      count: payments.length,
      payments,
    },
  });
}

module.exports = {
  getPaymentConfig,
  createPaymentOrder,
  verifyPayment,
  listMyPayments,
};
