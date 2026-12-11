const Coupon = require('../models/Coupon');
const Quiz = require('../models/Quiz');
const QuizQuestion = require('../models/QuizQuestion');
const QuizAttempt = require('../models/QuizAttempt');
const TouristPlace = require('../models/TouristPlace');
const Review = require('../models/Review');
const Order = require('../models/Order');
const Customer = require('../models/Customer');
const Subscription = require('../models/Subscription');
const Restaurant = require('../models/Restaurant');
const {
  PLAN_CATALOG,
  getPlanConfig,
  createRazorpayCheckoutPayload,
  verifyRazorpaySignature,
} = require('../services/subscriptionService');

// ---------------- COUPONS ----------------
async function listCoupons(req, res, next) {
  try {
    const coupons = await Coupon.find({ restaurantId: req.restaurantId }).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, data: coupons });
  } catch (err) {
    next(err);
  }
}

async function createCoupon(req, res, next) {
  try {
    const {
      code,
      title,
      description,
      discountType,
      discountValue,
      minOrderAmount,
      maxDiscountAmount,
      validUntil,
      usageLimit,
      source,
      isActive,
    } = req.body;

    const coupon = await Coupon.create({
      restaurantId: req.restaurantId,
      code: String(code).toUpperCase().trim(),
      title: String(title).trim(),
      description: description || '',
      discountType: discountType || 'percentage',
      discountValue: Number(discountValue),
      minOrderAmount: Number(minOrderAmount) || 0,
      maxDiscountAmount: maxDiscountAmount ? Number(maxDiscountAmount) : null,
      validUntil: validUntil ? new Date(validUntil) : null,
      usageLimit: Number(usageLimit) || 0,
      source: source === 'quiz_reward' ? 'quiz_reward' : 'admin',
      isActive: typeof isActive === 'boolean' ? isActive : true,
    });

    return res.status(201).json({ success: true, data: coupon });
  } catch (err) {
    next(err);
  }
}

async function updateCoupon(req, res, next) {
  try {
    const coupon = await Coupon.findOne({ _id: req.params.id, restaurantId: req.restaurantId });
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found' });

    const fields = ['title', 'description', 'discountType', 'discountValue', 'minOrderAmount', 'maxDiscountAmount', 'usageLimit', 'isActive'];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) coupon[f] = req.body[f];
    });
    if (req.body.validUntil !== undefined) {
      coupon.validUntil = req.body.validUntil ? new Date(req.body.validUntil) : null;
    }

    await coupon.save();
    return res.json({ success: true, data: coupon });
  } catch (err) {
    next(err);
  }
}

async function deleteCoupon(req, res, next) {
  try {
    const coupon = await Coupon.findOneAndDelete({ _id: req.params.id, restaurantId: req.restaurantId });
    if (!coupon) return res.status(404).json({ success: false, message: 'Coupon not found' });
    return res.json({ success: true, message: 'Coupon deleted' });
  } catch (err) {
    next(err);
  }
}

// ---------------- QUIZZES ----------------
async function listQuizzes(req, res, next) {
  try {
    const quizzes = await Quiz.find({ restaurantId: req.restaurantId })
      .populate('rewardCouponId', 'code title')
      .sort({ createdAt: -1 })
      .lean();

    const quizIds = quizzes.map((q) => q._id);
    const [questions, attempts] = await Promise.all([
      QuizQuestion.find({ restaurantId: req.restaurantId, quizId: { $in: quizIds } })
        .sort({ sortOrder: 1, createdAt: 1 })
        .lean(),
      QuizAttempt.aggregate([
        { $match: { restaurantId: req.restaurantId, quizId: { $in: quizIds } } },
        { $group: { _id: '$quizId', count: { $sum: 1 } } },
      ]),
    ]);

    const attemptMap = new Map(attempts.map((a) => [String(a._id), a.count]));
    const enriched = quizzes.map((q) => ({
      ...q,
      questions: questions.filter((ques) => String(ques.quizId) === String(q._id)),
      attemptCount: attemptMap.get(String(q._id)) || 0,
    }));

    return res.json({ success: true, data: enriched });
  } catch (err) {
    next(err);
  }
}

async function createQuiz(req, res, next) {
  try {
    const {
      title,
      description,
      category,
      timeLimitSeconds,
      passingScorePercent,
      rewardPoints,
      rewardCouponId,
      isActive,
      questions = [],
    } = req.body;

    if (rewardCouponId) {
      const validCoupon = await Coupon.exists({ _id: rewardCouponId, restaurantId: req.restaurantId });
      if (!validCoupon) {
        return res.status(404).json({ success: false, message: 'Reward coupon not found in your restaurant' });
      }
    }

    const quiz = await Quiz.create({
      restaurantId: req.restaurantId,
      title: String(title).trim(),
      description: description || '',
      category: category || 'food_trivia',
      timeLimitSeconds: Number(timeLimitSeconds) || 90,
      passingScorePercent: Number(passingScorePercent) || 60,
      rewardPoints: Number(rewardPoints) || 50,
      rewardCouponId: rewardCouponId || null,
      isActive: typeof isActive === 'boolean' ? isActive : true,
    });

    if (Array.isArray(questions) && questions.length > 0) {
      await QuizQuestion.insertMany(
        questions.map((q, idx) => ({
          restaurantId: req.restaurantId,
          quizId: quiz._id,
          questionText: String(q.questionText).trim(),
          options: q.options,
          correctOptionIndex: Number(q.correctOptionIndex),
          points: Number(q.points) || 10,
          explanation: q.explanation || '',
          sortOrder: idx,
        }))
      );
    }

    const savedQuestions = await QuizQuestion.find({ restaurantId: req.restaurantId, quizId: quiz._id }).lean();
    return res.status(201).json({
      success: true,
      data: { ...quiz.toObject(), questions: savedQuestions },
    });
  } catch (err) {
    next(err);
  }
}

async function addQuizQuestion(req, res, next) {
  try {
    const { quizId } = req.params;
    const quiz = await Quiz.findOne({ _id: quizId, restaurantId: req.restaurantId });
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found' });

    const { questionText, options, correctOptionIndex, points, explanation } = req.body;
    const question = await QuizQuestion.create({
      restaurantId: req.restaurantId,
      quizId: quiz._id,
      questionText: String(questionText).trim(),
      options,
      correctOptionIndex: Number(correctOptionIndex),
      points: Number(points) || 10,
      explanation: explanation || '',
    });

    return res.status(201).json({ success: true, data: question });
  } catch (err) {
    next(err);
  }
}

async function deleteQuizQuestion(req, res, next) {
  try {
    const question = await QuizQuestion.findOneAndDelete({
      _id: req.params.questionId,
      restaurantId: req.restaurantId,
    });
    if (!question) return res.status(404).json({ success: false, message: 'Question not found' });
    return res.json({ success: true, message: 'Question deleted' });
  } catch (err) {
    next(err);
  }
}

async function toggleQuizStatus(req, res, next) {
  try {
    const quiz = await Quiz.findOne({ _id: req.params.id, restaurantId: req.restaurantId });
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found' });
    quiz.isActive = typeof req.body.isActive === 'boolean' ? req.body.isActive : !quiz.isActive;
    await quiz.save();
    return res.json({ success: true, data: quiz });
  } catch (err) {
    next(err);
  }
}

async function deleteQuiz(req, res, next) {
  try {
    const quiz = await Quiz.findOneAndDelete({ _id: req.params.id, restaurantId: req.restaurantId });
    if (!quiz) return res.status(404).json({ success: false, message: 'Quiz not found' });
    await QuizQuestion.deleteMany({ restaurantId: req.restaurantId, quizId: quiz._id });
    return res.json({ success: true, message: 'Quiz deleted' });
  } catch (err) {
    next(err);
  }
}

// ---------------- TOURIST PLACES ----------------
async function listTouristPlaces(req, res, next) {
  try {
    const places = await TouristPlace.find({ restaurantId: req.restaurantId })
      .sort({ isFeatured: -1, sortOrder: 1, createdAt: -1 })
      .lean();
    return res.json({ success: true, data: places });
  } catch (err) {
    next(err);
  }
}

async function createTouristPlace(req, res, next) {
  try {
    const place = await TouristPlace.create({
      restaurantId: req.restaurantId,
      name: String(req.body.name).trim(),
      category: req.body.category || 'Attraction',
      description: req.body.description || '',
      photos: Array.isArray(req.body.photos) ? req.body.photos : [],
      distance: req.body.distance || '',
      openingHours: req.body.openingHours || '',
      entryFee: req.body.entryFee || 'Free',
      address: req.body.address || '',
      googleMapsUrl: req.body.googleMapsUrl || '',
      contactInfo: req.body.contactInfo || '',
      isFeatured: Boolean(req.body.isFeatured),
      isVerifiedByAdmin: true,
    });
    return res.status(201).json({ success: true, data: place });
  } catch (err) {
    next(err);
  }
}

async function updateTouristPlace(req, res, next) {
  try {
    const place = await TouristPlace.findOne({ _id: req.params.id, restaurantId: req.restaurantId });
    if (!place) return res.status(404).json({ success: false, message: 'Tourist place not found' });

    const fields = [
      'name',
      'category',
      'description',
      'photos',
      'distance',
      'openingHours',
      'entryFee',
      'address',
      'googleMapsUrl',
      'contactInfo',
      'isFeatured',
    ];
    fields.forEach((f) => {
      if (req.body[f] !== undefined) place[f] = req.body[f];
    });
    await place.save();
    return res.json({ success: true, data: place });
  } catch (err) {
    next(err);
  }
}

async function deleteTouristPlace(req, res, next) {
  try {
    const place = await TouristPlace.findOneAndDelete({ _id: req.params.id, restaurantId: req.restaurantId });
    if (!place) return res.status(404).json({ success: false, message: 'Tourist place not found' });
    return res.json({ success: true, message: 'Tourist attraction deleted' });
  } catch (err) {
    next(err);
  }
}

// ---------------- REVIEWS & CUSTOMERS ----------------
async function listReviewsAdmin(req, res, next) {
  try {
    const reviews = await Review.find({ restaurantId: req.restaurantId }).sort({ createdAt: -1 }).lean();
    return res.json({ success: true, data: reviews });
  } catch (err) {
    next(err);
  }
}

async function replyOrModerateReview(req, res, next) {
  try {
    const review = await Review.findOne({ _id: req.params.id, restaurantId: req.restaurantId });
    if (!review) return res.status(404).json({ success: false, message: 'Review not found' });

    if (req.body.adminReply !== undefined) review.adminReply = String(req.body.adminReply).trim();
    if (typeof req.body.isPublished === 'boolean') review.isPublished = req.body.isPublished;
    await review.save();
    return res.json({ success: true, data: review });
  } catch (err) {
    next(err);
  }
}

async function listCustomersAdmin(req, res, next) {
  try {
    const customers = await Customer.find({ restaurantId: req.restaurantId })
      .sort({ totalSpent: -1, lastOrderAt: -1 })
      .limit(100)
      .lean();
    return res.json({ success: true, data: customers });
  } catch (err) {
    next(err);
  }
}

// ---------------- ANALYTICS DASHBOARD ----------------
async function getRestaurantAnalytics(req, res, next) {
  try {
    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfWeek = new Date(startOfToday);
    startOfWeek.setDate(startOfWeek.getDate() - 6);
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

    const baseMatch = { restaurantId: req.restaurantId };
    const nonCancelledMatch = { restaurantId: req.restaurantId, status: { $ne: 'Cancelled' } };

    const [
      todayStats,
      weekStats,
      monthStats,
      cancelledCount,
      totalOrdersCount,
      popularDishes,
      categoryPerformance,
      topTables,
      dailyRevenueSeries,
      reviewStats,
      recentReviews,
    ] = await Promise.all([
      Order.aggregate([
        { $match: { ...nonCancelledMatch, createdAt: { $gte: startOfToday } } },
        { $group: { _id: null, orders: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
      ]),
      Order.aggregate([
        { $match: { ...nonCancelledMatch, createdAt: { $gte: startOfWeek } } },
        { $group: { _id: null, orders: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
      ]),
      Order.aggregate([
        { $match: { ...nonCancelledMatch, createdAt: { $gte: startOfMonth } } },
        { $group: { _id: null, orders: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
      ]),
      Order.countDocuments({ ...baseMatch, status: 'Cancelled' }),
      Order.countDocuments(baseMatch),
      Order.aggregate([
        { $match: nonCancelledMatch },
        { $unwind: '$items' },
        {
          $group: {
            _id: '$items.name',
            quantitySold: { $sum: '$items.quantity' },
            revenue: { $sum: '$items.itemTotal' },
          },
        },
        { $sort: { quantitySold: -1 } },
        { $limit: 6 },
      ]),
      Order.aggregate([
        { $match: nonCancelledMatch },
        { $unwind: '$items' },
        {
          $lookup: {
            from: 'dishes',
            localField: 'items.dishId',
            foreignField: '_id',
            as: 'dishDoc',
          },
        },
        { $unwind: { path: '$dishDoc', preserveNullAndEmptyArrays: true } },
        {
          $lookup: {
            from: 'menucategories',
            localField: 'dishDoc.categoryId',
            foreignField: '_id',
            as: 'catDoc',
          },
        },
        { $unwind: { path: '$catDoc', preserveNullAndEmptyArrays: true } },
        {
          $group: {
            _id: { $ifNull: ['$catDoc.name', 'Uncategorized'] },
            itemsSold: { $sum: '$items.quantity' },
            revenue: { $sum: '$items.itemTotal' },
          },
        },
        { $sort: { revenue: -1 } },
        { $limit: 6 },
      ]),
      Order.aggregate([
        { $match: nonCancelledMatch },
        {
          $group: {
            _id: '$tableLabel',
            orders: { $sum: 1 },
            revenue: { $sum: '$totalAmount' },
          },
        },
        { $sort: { orders: -1 } },
        { $limit: 6 },
      ]),
      Order.aggregate([
        { $match: { ...nonCancelledMatch, createdAt: { $gte: startOfWeek } } },
        {
          $group: {
            _id: { $dateToString: { format: '%Y-%m-%d', date: '$createdAt' } },
            orders: { $sum: 1 },
            revenue: { $sum: '$totalAmount' },
          },
        },
        { $sort: { _id: 1 } },
      ]),
      Review.aggregate([
        { $match: { restaurantId: req.restaurantId } },
        { $group: { _id: null, avgRating: { $avg: '$rating' }, count: { $sum: 1 } } },
      ]),
      Review.find({ restaurantId: req.restaurantId }).sort({ createdAt: -1 }).limit(5).lean(),
    ]);

    const monthOrders = monthStats[0]?.orders || 0;
    const monthRevenue = monthStats[0]?.revenue || 0;
    const averageOrderValue = monthOrders > 0 ? Math.round((monthRevenue / monthOrders) * 100) / 100 : 0;

    return res.json({
      success: true,
      data: {
        summary: {
          todayOrders: todayStats[0]?.orders || 0,
          todayRevenue: Math.round((todayStats[0]?.revenue || 0) * 100) / 100,
          weeklyOrders: weekStats[0]?.orders || 0,
          weeklyRevenue: Math.round((weekStats[0]?.revenue || 0) * 100) / 100,
          monthlyOrders: monthOrders,
          monthlyRevenue: Math.round(monthRevenue * 100) / 100,
          averageOrderValue,
          cancelledOrders: cancelledCount,
          totalOrders: totalOrdersCount,
          averageRating: Math.round((reviewStats[0]?.avgRating || 0) * 10) / 10,
          totalReviews: reviewStats[0]?.count || 0,
        },
        popularDishes: popularDishes.map((d) => ({ name: d._id, quantitySold: d.quantitySold, revenue: d.revenue })),
        categoryPerformance: categoryPerformance.map((c) => ({
          category: c._id,
          itemsSold: c.itemsSold,
          revenue: c.revenue,
        })),
        mostUsedTables: topTables.map((t) => ({ table: t._id, orders: t.orders, revenue: t.revenue })),
        dailyRevenueSeries: dailyRevenueSeries.map((d) => ({ date: d._id, orders: d.orders, revenue: d.revenue })),
        recentReviews,
      },
    });
  } catch (err) {
    next(err);
  }
}

// ---------------- SUBSCRIPTION & BILLING ----------------
async function getSubscriptionDetails(req, res, next) {
  try {
    const subscription = await Subscription.findOne({ restaurantId: req.restaurantId }).lean();
    return res.json({
      success: true,
      data: {
        subscription,
        plans: Object.values(PLAN_CATALOG),
      },
    });
  } catch (err) {
    next(err);
  }
}

async function initiateSubscriptionUpgrade(req, res, next) {
  try {
    const { plan, billingCycle = 'monthly' } = req.body;
    if (!PLAN_CATALOG[plan]) {
      return res.status(400).json({ success: false, message: 'Invalid plan selected' });
    }

    const checkout = createRazorpayCheckoutPayload({
      restaurantId: req.restaurantId,
      plan,
      billingCycle,
    });

    // If FREE plan, activate immediately; if paid and Razorpay is in test/preview mode,
    // return checkout payload so frontend can complete/confirm when Razorpay is configured.
    if (plan === 'FREE') {
      const cfg = getPlanConfig('FREE');
      const [sub] = await Promise.all([
        Subscription.findOneAndUpdate(
          { restaurantId: req.restaurantId },
          { plan: 'FREE', billingCycle, amount: 0, features: cfg.features, status: 'active' },
          { new: true, upsert: true }
        ),
        Restaurant.findByIdAndUpdate(req.restaurantId, { planTier: 'FREE' }),
      ]);
      return res.json({ success: true, message: 'Switched to FREE plan', data: { subscription: sub, checkout } });
    }

    return res.json({
      success: true,
      message: checkout.configured
        ? 'Razorpay checkout order prepared'
        : 'Razorpay keys not configured yet — preview checkout payload prepared.',
      data: { checkout },
    });
  } catch (err) {
    next(err);
  }
}

async function verifySubscriptionPayment(req, res, next) {
  try {
    const { plan, billingCycle = 'monthly', orderId, paymentId, signature, demoConfirm } = req.body;
    const cfg = getPlanConfig(plan);

    const verified = verifyRazorpaySignature({ orderId, paymentId, signature });
    if (!verified && !(process.env.NODE_ENV !== 'production' && demoConfirm === true)) {
      return res.status(400).json({
        success: false,
        message: 'Razorpay signature verification failed or keys not configured',
      });
    }

    const amount = billingCycle === 'yearly' ? cfg.yearlyPrice : cfg.monthlyPrice;
    const endDate = new Date();
    endDate.setDate(endDate.getDate() + (billingCycle === 'yearly' ? 365 : 30));

    const [subscription] = await Promise.all([
      Subscription.findOneAndUpdate(
        { restaurantId: req.restaurantId },
        {
          plan: cfg.plan,
          billingCycle,
          amount,
          status: 'active',
          startDate: new Date(),
          endDate,
          razorpayOrderId: orderId || '',
          razorpayPaymentId: paymentId || '',
          features: cfg.features,
        },
        { new: true, upsert: true }
      ),
      Restaurant.findByIdAndUpdate(req.restaurantId, { planTier: cfg.plan }),
    ]);

    return res.json({
      success: true,
      message: `Upgraded to ${cfg.name} plan`,
      data: { subscription },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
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
};
