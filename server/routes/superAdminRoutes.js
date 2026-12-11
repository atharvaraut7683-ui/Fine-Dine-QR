const express = require('express');
const {
  getPlatformOverview,
  listRestaurants,
  updateRestaurantStatus,
  updateRestaurantSubscription,
} = require('../controllers/superAdminController');
const { protect, authorize } = require('../middleware/auth');

const router = express.Router();

router.use(protect, authorize('super_admin'));

router.get('/overview', getPlatformOverview);
router.get('/restaurants', listRestaurants);
router.patch('/restaurants/:id/status', updateRestaurantStatus);
router.patch('/restaurants/:id/subscription', updateRestaurantSubscription);

module.exports = router;
