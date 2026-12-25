const mongoose = require('mongoose');
const { mongoUri, nodeEnv } = require('./env');

// Maps Mongoose numeric readyState codes to readable labels for health checks
const CONNECTION_STATES = {
  0: 'disconnected',
  1: 'connected',
  2: 'connecting',
  3: 'disconnecting',
};

let listenersRegistered = false;

function registerConnectionListeners() {
  if (listenersRegistered) return;
  listenersRegistered = true;

  mongoose.connection.on('connected', () => {
    console.log('[DB] MongoDB connection established.');
  });

  mongoose.connection.on('error', (err) => {
    console.error('[DB] MongoDB connection error:', err.message);
  });

  mongoose.connection.on('disconnected', () => {
    console.warn('[DB] MongoDB disconnected.');
  });
}

/**
 * Connects to MongoDB Atlas using Mongoose.
 * In development, if MONGO_URI is missing or still uses the placeholder template,
 * logs a clear warning instead of crashing so API setup can still be verified.
 */
async function connectDB() {
  registerConnectionListeners();

  const isPlaceholder =
    !mongoUri ||
    mongoUri.includes('<username>') ||
    mongoUri.includes('<password>') ||
    mongoUri.includes('<cluster>');

  if (isPlaceholder) {
    const message =
      '[DB] MONGO_URI is not configured yet. Copy backend/.env.example to backend/.env and add your MongoDB Atlas connection string.';
    if (nodeEnv === 'production') {
      throw new Error(message);
    }
    console.warn(message);
    return false;
  }

  try {
    await mongoose.connect(mongoUri, {
      serverSelectionTimeoutMS: 10000,
    });
    return true;
  } catch (err) {
    console.error('[DB] Failed to connect to MongoDB Atlas:', err.message);
    if (nodeEnv === 'production') {
      throw err;
    }
    return false;
  }
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
}

function getDBStatus() {
  return CONNECTION_STATES[mongoose.connection.readyState] || 'unknown';
}

module.exports = {
  connectDB,
  disconnectDB,
  getDBStatus,
};
