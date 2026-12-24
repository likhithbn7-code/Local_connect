const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const { clientUrl, nodeEnv } = require('./config/env');
const { apiLimiter, authLimiter } = require('./middleware/rateLimit');
const apiRoutes = require('./routes');
const notFound = require('./middleware/notFound');
const errorHandler = require('./middleware/errorHandler');

const app = express();

// Trust the first proxy hop in production (Render / Railway / Nginx) for accurate req.ip
if (nodeEnv === 'production') {
  app.set('trust proxy', 1);
}

// Set secure HTTP response headers and hide Express fingerprint
app.disable('x-powered-by');
app.use(helmet());

// Restrict browser requests to the configured frontend origin(s)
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

// Rate limiting: stricter limit on login/register to slow brute-force attempts
app.use('/api/v1/auth/login', authLimiter);
app.use('/api/v1/auth/register', authLimiter);
app.use('/api/v1', apiLimiter);

// Mount versioned REST API routes
app.use('/api/v1', apiRoutes);

// Catch unmatched routes (404) and handle all errors centrally
app.use(notFound);
app.use(errorHandler);

module.exports = app;
