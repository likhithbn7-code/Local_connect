const express = require('express');
const {
  register,
  login,
  getCurrentUser,
  changePassword,
} = require('../controllers/authController');
const { protect } = require('../middleware/auth');

const router = express.Router();

// Public authentication routes
router.post('/register', register);
router.post('/login', login);

// Protected authentication routes
router.get('/me', protect, getCurrentUser);
router.patch('/change-password', protect, changePassword);

module.exports = router;
