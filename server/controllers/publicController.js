const crypto = require('crypto');
const Restaurant = require('../models/Restaurant');
const RestaurantSettings = require('../models/RestaurantSettings');
const MenuCategory = require('../models/MenuCategory');
const Dish = require('../models/Dish');
const Table = require('../models/Table');
const Order = require('../models/Order');
const Customer = require('../models/Customer');
const Coupon = require('../models/Coupon');
const Review = require('../models/Review');
const TouristPlace = require('../models/TouristPlace');
const Quiz = require('../models/Quiz');
const QuizQuestion = require('../models/QuizQuestion');
const QuizAttempt = require('../models/QuizAttempt');
const { buildWhatsAppOrderSummary, buildWhatsAppClickToChatUrl } = require('../utils/whatsapp');
const { emitToRestaurant } = require('../services/realtimeService');

function getTodayDateKey() {
  return new Date().toISOString().slice(0, 10);
}

async function resolveActiveRestaurant(slug) {
  const restaurant = await Restaurant.findOne({ slug: String(slug).toLowerCase().trim() }).lean();
  if (!restaurant) {
    const err = new Error('Restaurant not found');
    err.statusCode = 404;
    throw err;
  }
  if (restaurant.status === 'suspended') {
    const err = new Error('This restaurant is currently unavailable');
    err.statusCode = 403;
    throw err;
  }
  if (!restaurant.isPublished) {
    const err = new Error('This restaurant menu is not published yet');
    err.statusCode = 404;
    throw err;
  }
  return restaurant;
}

async function computeCouponDiscount({ restaurantId, couponCode, subtotal }) {
  if (!couponCode) return { discountAmount: 0, coupon: null };
  const now = new Date();
  const coupon = await Coupon.findOne({
    restaurantId,
    code: String(couponCode).toUpperCase().trim(),
    isActive: true,
  });

  if (!coupon) {
    const err = new Error('Invalid or inactive coupon code');
    err.statusCode = 400;
    throw err;
  }
  if (coupon.validFrom && coupon.validFrom > now) {
    const err = new Error('This coupon is not active yet');
    err.statusCode = 400;
    throw err;
  }
  if (coupon.validUntil && coupon.validUntil < now) {
    const err = new Error('This coupon has expired');
    err.statusCode = 400;
    throw err;
  }
  if (coupon.usageLimit > 0 && coupon.usedCount >= coupon.usageLimit) {
    const err = new Error('Coupon usage limit reached');
    err.statusCode = 400;
    throw err;
  }
  if (subtotal < coupon.minOrderAmount) {
    const err = new Error(`Minimum order of ${coupon.minOrderAmount} required for this coupon`);
    err.statusCode = 400;
    throw err;
  }

  let discount =
    coupon.discountType === 'percentage'
      ? (subtotal * coupon.discountValue) / 100
      : coupon.discountValue;

  if (coupon.maxDiscountAmount && discount > coupon.maxDiscountAmount) {
    discount = coupon.maxDiscountAmount;
  }
  discount = Math.min(subtotal, Math.round(discount * 100) / 100);
  return { discountAmount: discount, coupon };
}

async function getPublicMenu(req, res, next) {
  try {
    const { slug } = req.params;
    const { table: tableToken } = req.query;

    const restaurant = await resolveActiveRestaurant(slug);
    const now = new Date();

    const [settings, categories, dishes, coupons, reviews, touristPlaces, quizzes] = await Promise.all([
      RestaurantSettings.findOne({ restaurantId: restaurant._id }).lean(),
      MenuCategory.find({ restaurantId: restaurant._id, isActive: true }).sort({ sortOrder: 1, createdAt: 1 }).lean(),
      Dish.find({ restaurantId: restaurant._id }).sort({ isFeatured: -1, isBestSeller: -1, createdAt: 1 }).lean(),
      Coupon.find({
        restaurantId: restaurant._id,
        isActive: true,
        source: 'admin',
        $or: [{ validUntil: null }, { validUntil: { $gte: now } }],
      })
        .select('code title description discountType discountValue minOrderAmount maxDiscountAmount validUntil')
        .lean(),
      Review.find({ restaurantId: restaurant._id, isPublished: true }).sort({ createdAt: -1 }).limit(30).lean(),
      TouristPlace.find({ restaurantId: restaurant._id, isVerifiedByAdmin: true })
        .sort({ isFeatured: -1, sortOrder: 1 })
        .lean(),
      Quiz.find({ restaurantId: restaurant._id, isActive: true }).lean(),
    ]);

    let tableInfo = null;
    let tableError = null;
    if (tableToken) {
      const tableDoc = await Table.findOneAndUpdate(
        { restaurantId: restaurant._id, qrToken: String(tableToken).trim(), isActive: true },
        { $inc: { scanCount: 1 } },
        { new: true }
      ).lean();

      if (tableDoc) {
        tableInfo = {
          tableNumber: tableDoc.tableNumber,
          label: tableDoc.label,
          qrToken: tableDoc.qrToken,
        };
      } else {
        tableError = 'Invalid or inactive table QR code for this restaurant';
      }
    }

    const totalReviews = reviews.length;
    const averageRating =
      totalReviews > 0
        ? Math.round((reviews.reduce((sum, r) => sum + r.rating, 0) / totalReviews) * 10) / 10
        : 0;

    // Attach question counts without exposing questions/answers
    const quizQuestionCounts = await QuizQuestion.aggregate([
      { $match: { restaurantId: restaurant._id } },
      { $group: { _id: '$quizId', count: { $sum: 1 } } },
    ]);
    const qCountMap = new Map(quizQuestionCounts.map((q) => [String(q._id), q.count]));

    const safeQuizzes = quizzes
      .map((q) => ({
        _id: q._id,
        title: q.title,
        description: q.description,
        category: q.category,
        timeLimitSeconds: q.timeLimitSeconds,
        passingScorePercent: q.passingScorePercent,
        rewardPoints: q.rewardPoints,
        hasCouponReward: Boolean(q.rewardCouponId),
        questionCount: qCountMap.get(String(q._id)) || 0,
      }))
      .filter((q) => q.questionCount > 0);

    return res.json({
      success: true,
      data: {
        restaurant: {
          _id: restaurant._id,
          name: restaurant.name,
          slug: restaurant.slug,
          logoUrl: restaurant.logoUrl,
          coverImageUrl: restaurant.coverImageUrl,
          description: restaurant.description,
          cuisineTypes: restaurant.cuisineTypes,
          address: restaurant.address,
          contactNumber: restaurant.contactNumber,
          whatsappNumber: restaurant.whatsappNumber,
        },
        settings,
        table: tableInfo,
        tableError,
        categories,
        dishes,
        coupons,
        reviews: {
          items: reviews,
          totalReviews,
          averageRating,
        },
        touristPlaces,
        quizzes: safeQuizzes,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function validateCouponPublic(req, res, next) {
  try {
    const { slug } = req.params;
    const { code, subtotal } = req.body;
    const restaurant = await resolveActiveRestaurant(slug);
    const { discountAmount, coupon } = await computeCouponDiscount({
      restaurantId: restaurant._id,
      couponCode: code,
      subtotal: Number(subtotal) || 0,
    });

    return res.json({
      success: true,
      data: {
        code: coupon.code,
        title: coupon.title,
        discountAmount,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function placeOrderPublic(req, res, next) {
  try {
    const { slug } = req.params;
    const {
      tableToken,
      customerName = '',
      customerPhone = '',
      items = [],
      couponCode = '',
      specialInstructions = '',
      orderChannel = 'whatsapp',
    } = req.body;

    if (!Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ success: false, message: 'Cart cannot be empty' });
    }

    const restaurant = await resolveActiveRestaurant(slug);
    const settings = await RestaurantSettings.findOne({ restaurantId: restaurant._id }).lean();

    // Strict table binding: ONLY resolve table scoped to this restaurant using cryptographically signed qrToken
    let tableDoc = null;
    if (tableToken) {
      tableDoc = await Table.findOne({
        restaurantId: restaurant._id,
        qrToken: String(tableToken).trim(),
        isActive: true,
      }).lean();

      if (!tableDoc) {
        return res.status(400).json({
          success: false,
          message: 'Invalid or expired table QR identifier for this restaurant',
        });
      }
    }

    // Fetch authoritative dish prices from database scoped strictly to restaurant._id
    const dishIds = items.map((i) => i.dishId);
    const dbDishes = await Dish.find({
      _id: { $in: dishIds },
      restaurantId: restaurant._id,
    }).lean();

    const dishMap = new Map(dbDishes.map((d) => [String(d._id), d]));

    const computedItems = [];
    let subtotal = 0;

    for (const item of items) {
      const dish = dishMap.get(String(item.dishId));
      if (!dish) {
        return res.status(400).json({
          success: false,
          message: 'One or more dishes do not belong to this restaurant',
        });
      }
      if (!dish.isAvailable) {
        return res.status(400).json({
          success: false,
          message: `${dish.name} is currently unavailable`,
        });
      }

      const quantity = Math.min(100, Math.max(1, parseInt(item.quantity, 10) || 1));

      // Resolve variant price from authoritative dish variants
      let unitPrice = dish.price;
      let selectedVariant = { name: '', price: 0 };
      if (item.variantName && Array.isArray(dish.variants) && dish.variants.length > 0) {
        const matchedVariant = dish.variants.find((v) => v.name === item.variantName);
        if (matchedVariant) {
          unitPrice = matchedVariant.price;
          selectedVariant = { name: matchedVariant.name, price: matchedVariant.price };
        }
      }

      // Resolve add-ons from authoritative dish addOns
      const selectedAddOns = [];
      if (Array.isArray(item.addOnNames)) {
        for (const aName of item.addOnNames) {
          const matched = (dish.addOns || []).find((a) => a.name === aName);
          if (matched) {
            selectedAddOns.push({ name: matched.name, price: matched.price });
          }
        }
      }

      // Resolve sauces from authoritative dish sauces
      const selectedSauces = [];
      if (Array.isArray(item.sauceNames)) {
        for (const sName of item.sauceNames) {
          const matched = (dish.sauces || []).find((s) => s.name === sName);
          if (matched) {
            selectedSauces.push({ name: matched.name, price: matched.price });
          }
        }
      }

      const extrasTotal =
        selectedAddOns.reduce((sum, a) => sum + a.price, 0) +
        selectedSauces.reduce((sum, s) => sum + s.price, 0);

      const itemTotal = Math.round((unitPrice + extrasTotal) * quantity * 100) / 100;
      subtotal += itemTotal;

      computedItems.push({
        dishId: dish._id,
        name: dish.name,
        quantity,
        unitPrice,
        variant: selectedVariant,
        addOns: selectedAddOns,
        sauces: selectedSauces,
        specialInstructions: item.specialInstructions ? String(item.specialInstructions).slice(0, 300) : '',
        itemTotal,
      });
    }

    subtotal = Math.round(subtotal * 100) / 100;

    // Coupon discount calculation
    const { discountAmount, coupon } = await computeCouponDiscount({
      restaurantId: restaurant._id,
      couponCode,
      subtotal,
    });

    const taxableAmount = Math.max(0, subtotal - discountAmount);
    const gstPercentage = settings?.gstEnabled ? Number(settings.gstPercentage || 0) : 0;
    const gstAmount = Math.round(((taxableAmount * gstPercentage) / 100) * 100) / 100;
    const totalAmount = Math.round((taxableAmount + gstAmount) * 100) / 100;

    // Loyalty points calculation
    const loyaltyEnabled = settings?.loyaltyConfig?.enabled !== false;
    const pointsPer100 = settings?.loyaltyConfig?.pointsPer100Spent || 10;
    const loyaltyPointsEarned = loyaltyEnabled ? Math.floor((totalAmount / 100) * pointsPer100) : 0;

    // Customer upsert scoped to restaurantId if phone provided
    let customerId = null;
    const cleanPhone = String(customerPhone || '').trim();
    if (cleanPhone) {
      const customer = await Customer.findOneAndUpdate(
        { restaurantId: restaurant._id, phone: cleanPhone },
        {
          $set: {
            name: String(customerName || 'Guest').trim() || 'Guest',
            lastOrderAt: new Date(),
          },
          $inc: {
            totalOrders: 1,
            totalSpent: totalAmount,
            loyaltyPoints: loyaltyPointsEarned,
          },
        },
        { new: true, upsert: true, setDefaultsOnInsert: true }
      );
      customerId = customer._id;
    }

    const orderNumber = `DQ-${Date.now().toString().slice(-5)}${crypto.randomBytes(2).toString('hex').toUpperCase()}`;

    const orderPayload = {
      restaurantId: restaurant._id,
      orderNumber,
      tableId: tableDoc ? tableDoc._id : null,
      tableNumber: tableDoc ? tableDoc.tableNumber : 'Counter',
      tableLabel: tableDoc ? tableDoc.label : 'Walk-in / Self Pickup',
      customerId,
      customerName: String(customerName || '').trim(),
      customerPhone: cleanPhone,
      items: computedItems,
      subtotal,
      gstAmount,
      gstPercentage,
      discountAmount,
      couponCode: coupon ? coupon.code : '',
      loyaltyPointsEarned,
      totalAmount,
      status: 'Pending',
      statusHistory: [{ status: 'Pending', changedAt: new Date(), note: 'Order placed by customer' }],
      orderChannel: orderChannel === 'web' ? 'web' : 'whatsapp',
      specialInstructions: String(specialInstructions || '').trim(),
    };

    const whatsappSummary = buildWhatsAppOrderSummary({
      restaurant,
      settings,
      order: orderPayload,
    });
    const whatsappUrl = buildWhatsAppClickToChatUrl({
      whatsappNumber: restaurant.whatsappNumber || restaurant.contactNumber,
      messageText: whatsappSummary,
    });
    orderPayload.whatsappUrl = whatsappUrl;

    const order = await Order.create(orderPayload);

    // Increment coupon usage and dish order counts
    const updatePromises = computedItems.map((ci) =>
      Dish.updateOne({ _id: ci.dishId, restaurantId: restaurant._id }, { $inc: { orderCount: ci.quantity } })
    );
    if (coupon) {
      updatePromises.push(Coupon.updateOne({ _id: coupon._id }, { $inc: { usedCount: 1 } }));
    }
    await Promise.all(updatePromises);

    emitToRestaurant(restaurant._id, 'order:created', order);

    return res.status(201).json({
      success: true,
      message: 'Order saved successfully',
      data: {
        order,
        whatsappUrl,
        whatsappSummary,
        clickToChatNotice:
          'WhatsApp Click-to-Chat opens with your pre-filled order message. Please press Send in WhatsApp to deliver it to the restaurant.',
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getOrderStatusPublic(req, res, next) {
  try {
    const { slug, orderNumber } = req.params;
    const restaurant = await resolveActiveRestaurant(slug);
    const order = await Order.findOne({
      restaurantId: restaurant._id,
      orderNumber: String(orderNumber).trim(),
    })
      .select('orderNumber tableLabel status statusHistory totalAmount items createdAt whatsappUrl')
      .lean();

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    return res.json({ success: true, data: order });
  } catch (err) {
    next(err);
  }
}

async function submitReviewPublic(req, res, next) {
  try {
    const { slug } = req.params;
    const { customerName, rating, comment = '', dishTags = [], orderId = null } = req.body;
    const restaurant = await resolveActiveRestaurant(slug);

    const review = await Review.create({
      restaurantId: restaurant._id,
      orderId: orderId || null,
      customerName: String(customerName).trim(),
      rating: Math.min(5, Math.max(1, Number(rating))),
      comment: String(comment).trim(),
      dishTags: Array.isArray(dishTags) ? dishTags.slice(0, 5) : [],
      isPublished: true,
    });

    return res.status(201).json({
      success: true,
      message: 'Thank you for your feedback!',
      data: review,
    });
  } catch (err) {
    next(err);
  }
}

async function getQuizForPlayPublic(req, res, next) {
  try {
    const { slug, quizId } = req.params;
    const restaurant = await resolveActiveRestaurant(slug);

    const quiz = await Quiz.findOne({ _id: quizId, restaurantId: restaurant._id, isActive: true }).lean();
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found' });
    }

    // NEVER return correctOptionIndex or explanation before submission
    const questions = await QuizQuestion.find({ restaurantId: restaurant._id, quizId: quiz._id })
      .sort({ sortOrder: 1, createdAt: 1 })
      .select('_id questionText options points sortOrder')
      .lean();

    return res.json({
      success: true,
      data: {
        quiz: {
          _id: quiz._id,
          title: quiz.title,
          description: quiz.description,
          category: quiz.category,
          timeLimitSeconds: quiz.timeLimitSeconds,
          passingScorePercent: quiz.passingScorePercent,
          rewardPoints: quiz.rewardPoints,
        },
        questions,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function submitQuizAttemptPublic(req, res, next) {
  try {
    const { slug, quizId } = req.params;
    const { playerSessionId, playerName, playerPhone = '', tableNumber = '', answers = [], timeTakenSeconds = 0 } =
      req.body;

    if (!playerSessionId || String(playerSessionId).trim().length < 6) {
      return res.status(400).json({ success: false, message: 'Valid player session ID is required' });
    }

    const restaurant = await resolveActiveRestaurant(slug);
    const quiz = await Quiz.findOne({ _id: quizId, restaurantId: restaurant._id, isActive: true }).lean();
    if (!quiz) {
      return res.status(404).json({ success: false, message: 'Quiz not found' });
    }

    const todayKey = getTodayDateKey();
    const cleanSession = String(playerSessionId).trim();

    // Prevent duplicate reward abuse per quiz per session per day
    const alreadyClaimedToday = await QuizAttempt.findOne({
      restaurantId: restaurant._id,
      quizId: quiz._id,
      playerSessionId: cleanSession,
      attemptDateKey: todayKey,
      rewardClaimed: true,
    }).lean();

    const questions = await QuizQuestion.find({ restaurantId: restaurant._id, quizId: quiz._id }).lean();
    if (questions.length === 0) {
      return res.status(400).json({ success: false, message: 'Quiz has no questions' });
    }

    const answerMap = new Map(
      (Array.isArray(answers) ? answers : []).map((a) => [String(a.questionId), Number(a.selectedOptionIndex)])
    );

    let score = 0;
    let maxScore = 0;
    let correctCount = 0;
    const gradedAnswers = [];
    const breakdowns = [];

    for (const q of questions) {
      maxScore += q.points;
      const selected = answerMap.has(String(q._id)) ? answerMap.get(String(q._id)) : -1;
      const isCorrect = selected === q.correctOptionIndex;
      if (isCorrect) {
        score += q.points;
        correctCount += 1;
      }
      gradedAnswers.push({
        questionId: q._id,
        selectedOptionIndex: selected,
        isCorrect,
      });
      breakdowns.push({
        questionId: q._id,
        questionText: q.questionText,
        selectedOptionIndex: selected,
        correctOptionIndex: q.correctOptionIndex,
        isCorrect,
        explanation: q.explanation,
      });
    }

    const percentage = maxScore > 0 ? Math.round((score / maxScore) * 100) : 0;
    const passed = percentage >= (quiz.passingScorePercent || 60);

    let rewardClaimed = false;
    let rewardCouponCode = '';
    let rewardMessage = '';

    if (passed && !alreadyClaimedToday) {
      rewardClaimed = true;
      if (quiz.rewardCouponId) {
        const rewardCoupon = await Coupon.findOne({
          _id: quiz.rewardCouponId,
          restaurantId: restaurant._id,
          isActive: true,
        }).lean();
        if (rewardCoupon) {
          rewardCouponCode = rewardCoupon.code;
        }
      }
      if (playerPhone && quiz.rewardPoints > 0) {
        await Customer.findOneAndUpdate(
          { restaurantId: restaurant._id, phone: String(playerPhone).trim() },
          {
            $setOnInsert: { name: String(playerName).trim() },
            $inc: { loyaltyPoints: quiz.rewardPoints },
          },
          { upsert: true }
        );
      }
      rewardMessage = rewardCouponCode
        ? `Congratulations! Use code ${rewardCouponCode} at checkout.`
        : `Congratulations! You earned ${quiz.rewardPoints} bonus points.`;
    } else if (passed && alreadyClaimedToday) {
      rewardMessage = 'You already claimed today’s reward for this quiz. Score recorded on the leaderboard!';
    } else {
      rewardMessage = `You scored ${percentage}%. Reach ${quiz.passingScorePercent}% to unlock the reward!`;
    }

    const attempt = await QuizAttempt.create({
      restaurantId: restaurant._id,
      quizId: quiz._id,
      playerSessionId: cleanSession,
      playerName: String(playerName || 'Guest Player').trim(),
      playerPhone: String(playerPhone || '').trim(),
      tableNumber: String(tableNumber || '').trim(),
      answers: gradedAnswers,
      score,
      maxScore,
      correctCount,
      totalQuestions: questions.length,
      passed,
      timeTakenSeconds: Math.max(0, Number(timeTakenSeconds) || 0),
      rewardClaimed,
      rewardCouponCode,
      attemptDateKey: todayKey,
    });

    return res.status(201).json({
      success: true,
      data: {
        attemptId: attempt._id,
        score,
        maxScore,
        percentage,
        correctCount,
        totalQuestions: questions.length,
        passed,
        rewardClaimed,
        rewardCouponCode,
        rewardPoints: rewardClaimed ? quiz.rewardPoints : 0,
        rewardMessage,
        breakdowns,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getDailyLeaderboardPublic(req, res, next) {
  try {
    const { slug } = req.params;
    const restaurant = await resolveActiveRestaurant(slug);
    const todayKey = getTodayDateKey();

    const leaderboard = await QuizAttempt.find({
      restaurantId: restaurant._id,
      attemptDateKey: todayKey,
    })
      .sort({ score: -1, timeTakenSeconds: 1, createdAt: 1 })
      .limit(15)
      .select('playerName tableNumber score maxScore correctCount totalQuestions timeTakenSeconds createdAt')
      .lean();

    return res.json({
      success: true,
      data: {
        date: todayKey,
        leaderboard,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getPublicMenu,
  validateCouponPublic,
  placeOrderPublic,
  getOrderStatusPublic,
  submitReviewPublic,
  getQuizForPlayPublic,
  submitQuizAttemptPublic,
  getDailyLeaderboardPublic,
};
