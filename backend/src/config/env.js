const path = require('path');
const dotenv = require('dotenv');

// Load variables from backend/.env into process.env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const port = Number(process.env.PORT) || 5000;
const mongoUri = process.env.MONGO_URI || '';
const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';
const jwtSecret = process.env.JWT_SECRET || '';
const jwtExpiresIn = process.env.JWT_EXPIRES_IN || '7d';
const razorpayKeyId = process.env.RAZORPAY_KEY_ID || '';
const razorpayKeySecret = process.env.RAZORPAY_KEY_SECRET || '';

// In production, refuse to boot with missing critical configuration
if (nodeEnv === 'production' && !mongoUri) {
  throw new Error('MONGO_URI is required when NODE_ENV is set to "production".');
}

if (nodeEnv === 'production' && jwtSecret.length < 32) {
  throw new Error('JWT_SECRET must be at least 32 characters in production.');
}

// Reject invalid port values early so failures are easy to diagnose
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid PORT value "${process.env.PORT}". Expected an integer between 1 and 65535.`);
}

if (nodeEnv !== 'production' && !jwtSecret) {
  console.warn('[CONFIG] JWT_SECRET is not set in backend/.env. Auth endpoints will refuse to issue/verify tokens.');
}

module.exports = {
  nodeEnv,
  port,
  mongoUri,
  clientUrl,
  jwtSecret,
  jwtExpiresIn,
  razorpayKeyId,
  razorpayKeySecret,
};
