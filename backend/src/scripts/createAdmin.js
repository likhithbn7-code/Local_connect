/**
 * Secure CLI utility to create an admin account using environment variables.
 * Never hardcode admin credentials in source code!
 *
 * Usage (PowerShell):
 *   $env:ADMIN_NAME="Site Admin"
 *   $env:ADMIN_EMAIL="admin@yourdomain.com"
 *   $env:ADMIN_PASSWORD="StrongPassword123!"
 *   npm run create:admin
 */
const { connectDB, disconnectDB } = require('../config/db');
const User = require('../models/User');

async function createAdmin() {
  const fullName = (process.env.ADMIN_NAME || '').trim();
  const email = (process.env.ADMIN_EMAIL || '').trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD || '';

  if (!fullName || !email || password.length < 8) {
    console.error(
      'Missing or invalid env vars. Provide ADMIN_NAME, ADMIN_EMAIL, and ADMIN_PASSWORD (min 8 chars).'
    );
    process.exitCode = 1;
    return;
  }

  const connected = await connectDB();
  if (!connected) {
    process.exitCode = 1;
    return;
  }

  const existing = await User.findOne({ email });
  if (existing) {
    console.log(`[ADMIN] Account already exists for ${email} (role: ${existing.role}).`);
    await disconnectDB();
    return;
  }

  await User.create({
    fullName,
    email,
    password,
    role: 'admin',
  });

  console.log(`[ADMIN] Created admin account for ${email}.`);
  await disconnectDB();
}

createAdmin().catch(async (err) => {
  console.error('[ADMIN] Failed to create admin account:', err.message);
  await disconnectDB();
  process.exit(1);
});
