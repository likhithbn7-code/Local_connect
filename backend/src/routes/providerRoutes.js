const express = require('express');
const { findNearbyProviders } = require('../controllers/providerController');

const router = express.Router();

// Public geospatial discovery endpoint
router.get('/nearby', findNearbyProviders);

module.exports = router;
