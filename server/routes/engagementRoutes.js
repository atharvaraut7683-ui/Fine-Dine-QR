const express = require('express');
const { body } = require('express-validator');
const {
  listCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  listQuizzes,
  createQuiz,
  addQuizQuestion,
  deleteQuizQuestion,
  toggleQuizStatus,
  deleteQuiz,
  listTouristPlaces,
  createTouristPlace,
  updateTouristPlace,
  deleteTouristPlace,
  listReviewsAdmin,
  replyOrModerateReview,
  listCustomersAdmin,
  getRestaurantAnalytics,
  getSubscriptionDetails,
  initiateSubscriptionUpgrade,
  verifySubscriptionPayment,
} = require('../controllers/engagementController');
const { protect, authorize, tenantScope } = require('../middleware/auth');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.use(protect, authorize('restaurant_admin', 'staff'), tenantScope);

// Coupons
router.get('/coupons', listCoupons);
router.post(
  '/coupons',
  [
    body('code').trim().notEmpty().withMessage('Coupon code is required'),
    body('title').trim().notEmpty().withMessage('Title is required'),
    body('discountValue').isFloat({ min: 1 }).withMessage('Discount value must be at least 1'),
  ],
  validateRequest,
  createCoupon
);
router.put('/coupons/:id', updateCoupon);
router.delete('/coupons/:id', deleteCoupon);

// Quizzes
router.get('/quizzes', listQuizzes);
router.post(
  '/quizzes',
  [body('title').trim().notEmpty().withMessage('Quiz title is required')],
  validateRequest,
  createQuiz
);
router.post(
  '/quizzes/:quizId/questions',
  [
    body('questionText').trim().notEmpty().withMessage('Question text is required'),
    body('options').isArray({ min: 2, max: 6 }).withMessage('Provide 2 to 6 options'),
    body('correctOptionIndex').isInt({ min: 0 }).withMessage('Valid correct option index required'),
  ],
  validateRequest,
  addQuizQuestion
);
router.delete('/quizzes/questions/:questionId', deleteQuizQuestion);
router.patch('/quizzes/:id/toggle', toggleQuizStatus);
router.delete('/quizzes/:id', deleteQuiz);

// Tourist Places
router.get('/tourist-places', listTouristPlaces);
router.post(
  '/tourist-places',
  [body('name').trim().notEmpty().withMessage('Attraction name is required')],
  validateRequest,
  createTouristPlace
);
router.put('/tourist-places/:id', updateTouristPlace);
router.delete('/tourist-places/:id', deleteTouristPlace);

// Reviews & Customers
router.get('/reviews', listReviewsAdmin);
router.patch('/reviews/:id', replyOrModerateReview);
router.get('/customers', listCustomersAdmin);

// Analytics
router.get('/analytics', getRestaurantAnalytics);

// Subscriptions & Billing
router.get('/subscription', getSubscriptionDetails);
router.post('/subscription/checkout', initiateSubscriptionUpgrade);
router.post('/subscription/verify', verifySubscriptionPayment);

module.exports = router;
