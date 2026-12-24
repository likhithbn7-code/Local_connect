const express = require('express');
const healthRoutes = require('./healthRoutes');

const router = express.Router();

// Phase 1 routes
router.use('/health', healthRoutes);

// Future phase routes will be mounted here:
// router.use('/auth', authRoutes);
// router.use('/users', userRoutes);
// router.use('/categories', categoryRoutes);
// router.use('/services', serviceRoutes);
// router.use('/providers', providerRoutes);
// router.use('/requests', requestRoutes);
// router.use('/reviews', reviewRoutes);
// router.use('/notifications', notificationRoutes);
// router.use('/payments', paymentRoutes);
// router.use('/admin', adminRoutes);

module.exports = router;
