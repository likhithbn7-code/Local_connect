const mongoose = require('mongoose');

const VALID_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const VERIFICATION_STATUSES = ['pending', 'verified', 'rejected'];

const providerProfileSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      unique: true,
    },
    businessName: {
      type: String,
      trim: true,
      default: '',
      maxlength: [120, 'Business name cannot exceed 120 characters'],
    },
    bio: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Bio cannot exceed 1000 characters'],
    },
    experienceYears: {
      type: Number,
      default: 0,
      min: [0, 'Experience cannot be negative'],
      max: [60, 'Experience cannot exceed 60 years'],
    },
    serviceArea: {
      type: String,
      trim: true,
      default: '',
      maxlength: [150, 'Service area cannot exceed 150 characters'],
    },
    address: {
      street: { type: String, trim: true, default: '', maxlength: 200 },
      city: { type: String, trim: true, default: '', maxlength: 100 },
      state: { type: String, trim: true, default: '', maxlength: 100 },
      postalCode: { type: String, trim: true, default: '', maxlength: 20 },
    },
    // GeoJSON Point format required by MongoDB 2dsphere index: [longitude, latitude]
    // Left undefined until the provider supplies real coordinates (no fake defaults).
    location: {
      type: {
        type: String,
        enum: ['Point'],
      },
      coordinates: {
        type: [Number],
        validate: {
          validator(coords) {
            if (!coords || coords.length === 0) return true;
            if (coords.length !== 2) return false;
            const [lng, lat] = coords;
            return lng >= -180 && lng <= 180 && lat >= -90 && lat <= 90;
          },
          message: 'Location coordinates must be [longitude, latitude] within valid ranges',
        },
      },
    },
    availability: {
      isAvailable: { type: Boolean, default: true },
      workingDays: {
        type: [String],
        enum: VALID_DAYS,
        default: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'],
      },
      hours: {
        start: { type: String, trim: true, default: '09:00' },
        end: { type: String, trim: true, default: '18:00' },
      },
    },
    verificationStatus: {
      type: String,
      enum: VERIFICATION_STATUSES,
      default: 'pending',
    },
    averageRating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    totalReviews: {
      type: Number,
      default: 0,
      min: 0,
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

// Sparse 2dsphere index enables fast nearby / radius search in Phase 5
// without rejecting provider profiles that haven't saved coordinates yet.
providerProfileSchema.index({ location: '2dsphere' }, { sparse: true });

const ProviderProfile = mongoose.model('ProviderProfile', providerProfileSchema);

module.exports = ProviderProfile;
module.exports.VALID_DAYS = VALID_DAYS;
module.exports.VERIFICATION_STATUSES = VERIFICATION_STATUSES;
