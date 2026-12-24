const express = require('express');
const {
  listCategories,
  getCategory,
  createCategory,
  updateCategory,
  deactivateCategory,
} = require('../controllers/categoryController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

// Public browsing routes
router.get('/', listCategories);
router.get('/:idOrSlug', getCategory);

// Admin-only category management
router.post('/', protect, authorize('admin'), createCategory);
router.patch('/:id', protect, authorize('admin'), updateCategory);
router.delete('/:id', protect, authorize('admin'), deactivateCategory);

module.exports = router;
