const http = require('http');
const app = require('./app');
const { port, nodeEnv } = require('./config/env');
const { connectDB, disconnectDB } = require('./config/db');

let server;

async function startServer() {
  // Attempt MongoDB Atlas connection (warns in development if .env isn't configured yet)
  await connectDB();

  server = http.createServer(app);

  server.listen(port, () => {
    console.log(`[SERVER] Local Connect API running in ${nodeEnv} mode on http://localhost:${port}`);
    console.log(`[SERVER] Health check: http://localhost:${port}/api/v1/health`);
  });

  server.on('error', (err) => {
    console.error('[SERVER] HTTP server error:', err.message);
    process.exit(1);
  });
}

async function shutdown(signal) {
  console.log(`\n[SERVER] Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDB();
      console.log('[SERVER] Shutdown complete.');
      process.exit(0);
    });
  } else {
    await disconnectDB();
    process.exit(0);
  }
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

process.on('unhandledRejection', (reason) => {
  console.error('[SERVER] Unhandled Promise Rejection:', reason);
  shutdown('unhandledRejection');
});

startServer().catch((err) => {
  console.error('[SERVER] Failed to start:', err.message);
  process.exit(1);
});
