const express = require('express');
const { getMyRestaurant, updateMyRestaurant, uploadMedia } = require('../controllers/restaurantController');
const { protect, authorize, tenantScope } = require('../middleware/auth');
const { upload } = require('../middleware/upload');

const router = express.Router();

router.use(protect, authorize('restaurant_admin', 'staff'), tenantScope);

router.get('/me', getMyRestaurant);
router.put('/me', updateMyRestaurant);
router.post('/upload', upload.single('image'), uploadMedia);

module.exports = router;
