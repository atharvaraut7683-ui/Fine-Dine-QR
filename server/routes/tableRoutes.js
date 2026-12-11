const express = require('express');
const { body } = require('express-validator');
const {
  listTables,
  createTable,
  createBulkTables,
  updateTable,
  deleteTable,
} = require('../controllers/tableController');
const { protect, authorize, tenantScope } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(protect, authorize('restaurant_admin', 'staff'), tenantScope);

router.get('/', listTables);
router.post(
  '/',
  [body('tableNumber').notEmpty().withMessage('Table number is required')],
  validateRequest,
  createTable
);
router.post('/bulk', createBulkTables);
router.put('/:id', updateTable);
router.delete('/:id', deleteTable);

module.exports = router;
