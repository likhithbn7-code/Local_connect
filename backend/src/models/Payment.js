const mongoose = require('mongoose');

const PAYMENT_RECORD_STATUSES = ['created', 'paid', 'failed', 'refunded'];

const paymentSchema = new mongoose.Schema(
  {
    request: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'ServiceRequest',
      required: true,
      index: true,
    },
    customer: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
    // Razorpay expects amounts in smallest currency unit (e.g. INR paise: ₹1 = 100 paise)
    amountPaise: {
      type: Number,
      required: true,
      min: 100,
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
    },
    gateway: {
      type: String,
      default: 'razorpay',
    },
    razorpayOrderId: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    razorpayPaymentId: {
      type: String,
      default: '',
      trim: true,
    },
    razorpaySignature: {
      type: String,
      default: '',
      select: false,
    },
    status: {
      type: String,
      enum: PAYMENT_RECORD_STATUSES,
      default: 'created',
      index: true,
    },
    paidAt: {
      type: Date,
      default: null,
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.razorpaySignature;
        delete ret.__v;
        return ret;
      },
    },
  }
);

paymentSchema.index({ customer: 1, createdAt: -1 });
paymentSchema.index({ provider: 1, createdAt: -1 });

const Payment = mongoose.model('Payment', paymentSchema);

module.exports = Payment;
module.exports.PAYMENT_RECORD_STATUSES = PAYMENT_RECORD_STATUSES;
