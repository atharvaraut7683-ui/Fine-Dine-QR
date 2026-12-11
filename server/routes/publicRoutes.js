const express = require('express');
const { body } = require('express-validator');
const {
  getPublicMenu,
  validateCouponPublic,
  placeOrderPublic,
  getOrderStatusPublic,
  submitReviewPublic,
  getQuizForPlayPublic,
  submitQuizAttemptPublic,
  getDailyLeaderboardPublic,
} = require('../controllers/publicController');
const { validateRequest } = require('../middleware/validate');

const router = express.Router();

router.get('/menu/:slug', getPublicMenu);
router.post(
  '/menu/:slug/validate-coupon',
  [body('code').trim().notEmpty().withMessage('Coupon code is required')],
  validateRequest,
  validateCouponPublic
);
router.post(
  '/menu/:slug/orders',
  [body('items').isArray({ min: 1 }).withMessage('Order must contain at least one item')],
  validateRequest,
  placeOrderPublic
);
router.get('/menu/:slug/orders/:orderNumber', getOrderStatusPublic);
router.post(
  '/menu/:slug/reviews',
  [
    body('customerName').trim().notEmpty().withMessage('Your name is required'),
    body('rating').isInt({ min: 1, max: 5 }).withMessage('Rating must be between 1 and 5'),
  ],
  validateRequest,
  submitReviewPublic
);

router.get('/menu/:slug/quizzes/:quizId', getQuizForPlayPublic);
router.post(
  '/menu/:slug/quizzes/:quizId/submit',
  [
    body('playerSessionId').trim().notEmpty().withMessage('Session ID is required'),
    body('playerName').trim().notEmpty().withMessage('Player name is required'),
    body('answers').isArray().withMessage('Answers array is required'),
  ],
  validateRequest,
  submitQuizAttemptPublic
);
router.get('/menu/:slug/leaderboard', getDailyLeaderboardPublic);

module.exports = router;
