const mongoose = require('mongoose');

const CURRENCIES = ['INR', 'USD', 'EUR'];
const PRICE_UNITS = ['fixed', 'hourly', 'per_visit'];

const serviceSchema = new mongoose.Schema(
  {
    provider: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: [true, 'Provider reference is required'],
      index: true,
    },
    category: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Category',
      required: [true, 'Service category is required'],
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Service title is required'],
      trim: true,
      minlength: [3, 'Service title must be at least 3 characters'],
      maxlength: [100, 'Service title cannot exceed 100 characters'],
    },
    description: {
      type: String,
      required: [true, 'Service description is required'],
      trim: true,
      minlength: [10, 'Service description must be at least 10 characters'],
      maxlength: [1500, 'Service description cannot exceed 1500 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Service price is required'],
      min: [0, 'Price cannot be negative'],
    },
    currency: {
      type: String,
      enum: {
        values: CURRENCIES,
        message: `Currency must be one of: ${CURRENCIES.join(', ')}`,
      },
      default: 'INR',
    },
    priceUnit: {
      type: String,
      enum: {
        values: PRICE_UNITS,
        message: `Price unit must be one of: ${PRICE_UNITS.join(', ')}`,
      },
      default: 'per_visit',
    },
    durationMinutes: {
      type: Number,
      min: [15, 'Duration must be at least 15 minutes'],
      max: [1440, 'Duration cannot exceed 1440 minutes (24 hours)'],
      default: 60,
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    tags: {
      type: [String],
      default: [],
      validate: {
        validator(arr) {
          return Array.isArray(arr) && arr.length <= 10;
        },
        message: 'A service can have at most 10 tags',
      },
    },
  },
  {
    timestamps: true,
    toJSON: {
      transform(_doc, ret) {
        delete ret.__v;
        return ret;
      },
    },
  }
);

// Compound indexes for fast browsing and filtering
serviceSchema.index({ category: 1, isAvailable: 1, price: 1 });
serviceSchema.index({ provider: 1, isAvailable: 1 });
serviceSchema.index({ title: 'text', description: 'text', tags: 'text' });

const Service = mongoose.model('Service', serviceSchema);

module.exports = Service;
module.exports.CURRENCIES = CURRENCIES;
module.exports.PRICE_UNITS = PRICE_UNITS;
