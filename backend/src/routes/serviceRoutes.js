const express = require('express');
const {
  listServices,
  listMyServices,
  getServiceById,
  createService,
  updateService,
  deleteService,
} = require('../controllers/serviceController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Public discovery list
router.get('/', listServices);

// Provider's own listings (MUST be declared before /:id so "mine" isn't treated as an ID)
router.get('/mine', protect, authorize('provider'), listMyServices);

// Public single listing detail
router.get('/:id', getServiceById);

// Provider listing management
router.post('/', protect, authorize('provider'), createService);
router.patch('/:id', protect, authorize('provider'), updateService);
router.delete('/:id', protect, authorize('provider', 'admin'), deleteService);

module.exports = router;
