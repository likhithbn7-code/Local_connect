const path = require('path');
const dotenv = require('dotenv');

// Load variables from backend/.env into process.env
dotenv.config({ path: path.resolve(__dirname, '../../.env') });

const nodeEnv = process.env.NODE_ENV || 'development';
const port = Number(process.env.PORT) || 5000;
const mongoUri = process.env.MONGO_URI || '';
const clientUrl = process.env.CLIENT_URL || 'http://localhost:5173';

// In production, refuse to boot with missing critical configuration
if (nodeEnv === 'production' && !mongoUri) {
  throw new Error('MONGO_URI is required when NODE_ENV is set to "production".');
}

// Reject invalid port values early so failures are easy to diagnose
if (!Number.isInteger(port) || port < 1 || port > 65535) {
  throw new Error(`Invalid PORT value "${process.env.PORT}". Expected an integer between 1 and 65535.`);
}

module.exports = {
  nodeEnv,
  port,
  mongoUri,
  clientUrl,
};
