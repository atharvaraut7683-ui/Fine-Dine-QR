const express = require('express');
const { body } = require('express-validator');
const { listOrders, updateOrderStatus } = require('../controllers/orderController');
const { protect, authorize, tenantScope } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(protect, authorize('restaurant_admin', 'staff'), tenantScope);

router.get('/', listOrders);
router.patch(
  '/:id/status',
  [body('status').notEmpty().withMessage('Status is required')],
  validateRequest,
  updateOrderStatus
);

module.exports = router;
