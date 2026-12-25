const express = require('express');
const {
  getPaymentConfig,
  createPaymentOrder,
  verifyPayment,
  listMyPayments,
} = require('../controllers/paymentController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect);

router.get('/config', getPaymentConfig);
router.get('/mine', authorize('customer', 'provider'), listMyPayments);
router.post('/order', authorize('customer'), createPaymentOrder);
router.post('/verify', authorize('customer'), verifyPayment);

module.exports = router;
