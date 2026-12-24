const ApiError = require('../utils/ApiError');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[+\d\s\-()]{7,20}$/;
const PUBLIC_SIGNUP_ROLES = ['customer', 'provider'];

function isNonEmptyString(value) {
  return typeof value === 'string' && value.trim().length > 0;
}

function validateRegisterInput(body = {}) {
  const errors = [];

  if (!isNonEmptyString(body.fullName) || body.fullName.trim().length < 2) {
    errors.push('Full name must be at least 2 characters.');
  } else if (body.fullName.trim().length > 100) {
    errors.push('Full name cannot exceed 100 characters.');
  }

  if (!isNonEmptyString(body.email) || !EMAIL_REGEX.test(body.email.trim())) {
    errors.push('Please provide a valid email address.');
  }

  if (typeof body.password !== 'string' || body.password.length < 8) {
    errors.push('Password must be at least 8 characters long.');
  } else if (body.password.length > 72) {
    // bcrypt silently truncates passwords longer than 72 bytes
    errors.push('Password cannot exceed 72 characters.');
  }

  if (body.phone !== undefined && body.phone !== '') {
    if (typeof body.phone !== 'string' || !PHONE_REGEX.test(body.phone.trim())) {
      errors.push('Please provide a valid phone number.');
    }
  }

  const role = body.role === undefined ? 'customer' : body.role;
  if (!PUBLIC_SIGNUP_ROLES.includes(role)) {
    errors.push('Role must be either "customer" or "provider".');
  }

  if (errors.length > 0) {
    throw new ApiError(400, errors.join(' '));
  }

  return {
    fullName: body.fullName.trim(),
    email: body.email.trim().toLowerCase(),
    password: body.password,
    phone: typeof body.phone === 'string' ? body.phone.trim() : '',
    role,
  };
}

function validateLoginInput(body = {}) {
  const errors = [];

  if (!isNonEmptyString(body.email) || !EMAIL_REGEX.test(body.email.trim())) {
    errors.push('Please provide a valid email address.');
  }

  if (!isNonEmptyString(body.password)) {
    errors.push('Password is required.');
  }

  if (errors.length > 0) {
    throw new ApiError(400, errors.join(' '));
  }

  return {
    email: body.email.trim().toLowerCase(),
    password: body.password,
  };
}

function validateChangePasswordInput(body = {}) {
  const errors = [];

  if (!isNonEmptyString(body.currentPassword)) {
    errors.push('Current password is required.');
  }

  if (typeof body.newPassword !== 'string' || body.newPassword.length < 8) {
    errors.push('New password must be at least 8 characters long.');
  } else if (body.newPassword.length > 72) {
    errors.push('New password cannot exceed 72 characters.');
  }

  if (body.currentPassword && body.newPassword && body.currentPassword === body.newPassword) {
    errors.push('New password must be different from your current password.');
  }

  if (errors.length > 0) {
    throw new ApiError(400, errors.join(' '));
  }

  return {
    currentPassword: body.currentPassword,
    newPassword: body.newPassword,
  };
}

module.exports = {
  validateRegisterInput,
  validateLoginInput,
  validateChangePasswordInput,
};
