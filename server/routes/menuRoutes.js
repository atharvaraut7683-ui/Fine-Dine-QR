const express = require('express');
const { body } = require('express-validator');
const {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listDishes,
  createDish,
  updateDish,
  deleteDish,
} = require('../controllers/menuController');
const { protect, authorize, tenantScope } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(protect, authorize('restaurant_admin', 'staff'), tenantScope);

router.get('/categories', listCategories);
router.post(
  '/categories',
  [body('name').trim().notEmpty().withMessage('Category name is required')],
  validateRequest,
  createCategory
);
router.put('/categories/:id', updateCategory);
router.delete('/categories/:id', deleteCategory);

router.get('/dishes', listDishes);
router.post(
  '/dishes',
  [
    body('categoryId').isMongoId().withMessage('Valid category is required'),
    body('name').trim().notEmpty().withMessage('Dish name is required'),
    body('price').isFloat({ min: 0 }).withMessage('Valid price is required'),
  ],
  validateRequest,
  createDish
);
router.put('/dishes/:id', updateDish);
router.delete('/dishes/:id', deleteDish);

module.exports = router;
