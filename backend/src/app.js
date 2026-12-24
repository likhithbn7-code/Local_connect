const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const { clientUrl, nodeEnv } = require('./config/env');
const apiRoutes = require('./routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Set secure HTTP response headers
app.use(helmet());

// Restrict browser requests to the configured frontend origin
const allowedOrigins = clientUrl
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

app.use(
  cors({
    origin(origin, callback) {
      // Allow non-browser tools (Postman, curl) with no Origin header
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }
      const corsErr = new Error(`CORS blocked request from origin: ${origin}`);
      corsErr.statusCode = 403;
      return callback(corsErr);
    },
    credentials: true,
  })
);

// Parse incoming JSON and URL-encoded request bodies with sane size limits
app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true, limit: '1mb' }));

// Log HTTP requests in development/production (skip noisy logs in tests)
if (nodeEnv !== 'test') {
  app.use(morgan(nodeEnv === 'development' ? 'dev' : 'combined'));
}

// Root welcome endpoint
app.get('/', (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Welcome to the Local Connect API. Check /api/v1/health for server status.',
  });
});

// Mount versioned REST API routes
app.use('/api/v1', apiRoutes);

// Catch unmatched routes (404) and handle all errors centrally
app.use(notFound);
app.use(errorHandler);

module.exports = app;
