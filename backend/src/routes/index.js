const express = require('express');
const healthRoutes = require('./healthRoutes');
const authRoutes = require('./authRoutes');
const profileRoutes = require('./profileRoutes');
const categoryRoutes = require('./categoryRoutes');
const serviceRoutes = require('./serviceRoutes');
const providerRoutes = require('./providerRoutes');
const requestRoutes = require('./requestRoutes');

const router = express.Router();

// Phase 1 routes
router.use('/health', healthRoutes);

// Phase 2 routes
router.use('/auth', authRoutes);
router.use('/profiles', profileRoutes);

// Phase 3 routes
router.use('/categories', categoryRoutes);
router.use('/services', serviceRoutes);

// Phase 5 routes
router.use('/providers', providerRoutes);

// Phase 6 routes
router.use('/requests', requestRoutes);

// Future phase routes will be mounted here:
// router.use('/reviews', reviewRoutes);
// router.use('/notifications', notificationRoutes);
// router.use('/payments', paymentRoutes);
// router.use('/admin', adminRoutes);

module.exports = router;
