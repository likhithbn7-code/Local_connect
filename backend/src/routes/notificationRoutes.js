const express = require('express');
const {
  listMyNotifications,
  markAllRead,
  markOneRead,
} = require('../controllers/notificationController');
const { protect } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/', listMyNotifications);
// Declare /read-all BEFORE /:id/read so Express matches cleanly
router.patch('/read-all', markAllRead);
router.patch('/:id/read', markOneRead);

module.exports = router;
