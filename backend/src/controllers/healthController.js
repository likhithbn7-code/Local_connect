const { nodeEnv } = require('../config/env');
const { getDBStatus } = require('../config/db');

/**
 * GET /api/v1/health
 * Returns API health, server uptime, and current MongoDB connection state.
 */
function getHealth(req, res) {
  const dbStatus = getDBStatus();

  res.status(200).json({
    success: true,
    message: 'Local Connect API is running',
    data: {
      status: 'ok',
      environment: nodeEnv,
      uptimeSeconds: Math.round(process.uptime()),
      timestamp: new Date().toISOString(),
      database: dbStatus,
    },
  });
}

module.exports = {
  getHealth,
};
