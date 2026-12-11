const Restaurant = require('../models/Restaurant');
const Order = require('../models/Order');
const Customer = require('../models/Customer');
const Subscription = require('../models/Subscription');
const User = require('../models/User');
const { getPlanConfig } = require('../services/subscriptionService');

async function getPlatformOverview(req, res, next) {
  try {
    const [
      totalRestaurants,
      activeRestaurants,
      suspendedRestaurants,
      publishedRestaurants,
      totalOrders,
      totalCustomers,
      revenueAgg,
      planBreakdown,
      recentRestaurants,
    ] = await Promise.all([
      Restaurant.countDocuments(),
      Restaurant.countDocuments({ status: 'active' }),
      Restaurant.countDocuments({ status: 'suspended' }),
      Restaurant.countDocuments({ isPublished: true }),
      Order.countDocuments(),
      Customer.countDocuments(),
      Order.aggregate([
        { $match: { status: { $ne: 'Cancelled' } } },
        { $group: { _id: null, totalRevenue: { $sum: '$totalAmount' } } },
      ]),
      Restaurant.aggregate([
        { $group: { _id: '$planTier', count: { $sum: 1 } } },
      ]),
      Restaurant.find()
        .sort({ createdAt: -1 })
        .limit(8)
        .populate('ownerId', 'name email phone')
        .lean(),
    ]);

    return res.json({
      success: true,
      data: {
        metrics: {
          totalRestaurants,
          activeRestaurants,
          suspendedRestaurants,
          publishedRestaurants,
          totalOrders,
          totalCustomers,
          platformRevenue: revenueAgg[0]?.totalRevenue || 0,
        },
        planBreakdown,
        recentRestaurants,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function listRestaurants(req, res, next) {
  try {
    const { search = '', status = '', plan = '', page = 1, limit = 20 } = req.query;
    const query = {};

    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      query.$or = [{ name: regex }, { slug: regex }, { 'address.city': regex }];
    }
    if (status) query.status = status;
    if (plan) query.planTier = plan;

    const skip = (Math.max(1, Number(page)) - 1) * Math.min(50, Number(limit));
    const pageLimit = Math.min(50, Number(limit));

    const [restaurants, total] = await Promise.all([
      Restaurant.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(pageLimit)
        .populate('ownerId', 'name email phone isActive')
        .lean(),
      Restaurant.countDocuments(query),
    ]);

    const ids = restaurants.map((r) => r._id);
    const [orderCounts, customerCounts] = await Promise.all([
      Order.aggregate([
        { $match: { restaurantId: { $in: ids } } },
        { $group: { _id: '$restaurantId', count: { $sum: 1 }, revenue: { $sum: '$totalAmount' } } },
      ]),
      Customer.aggregate([
        { $match: { restaurantId: { $in: ids } } },
        { $group: { _id: '$restaurantId', count: { $sum: 1 } } },
      ]),
    ]);

    const orderMap = new Map(orderCounts.map((o) => [String(o._id), o]));
    const custMap = new Map(customerCounts.map((c) => [String(c._id), c.count]));

    const enriched = restaurants.map((r) => ({
      ...r,
      orderCount: orderMap.get(String(r._id))?.count || 0,
      revenue: orderMap.get(String(r._id))?.revenue || 0,
      customerCount: custMap.get(String(r._id)) || 0,
    }));

    return res.json({
      success: true,
      data: {
        restaurants: enriched,
        pagination: {
          total,
          page: Number(page),
          limit: pageLimit,
          pages: Math.ceil(total / pageLimit) || 1,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

async function updateRestaurantStatus(req, res, next) {
  try {
    const { id } = req.params;
    const { status } = req.body;
    if (!['active', 'suspended', 'pending'].includes(status)) {
      return res.status(400).json({ success: false, message: 'Invalid status value' });
    }

    const restaurant = await Restaurant.findByIdAndUpdate(
      id,
      { status },
      { new: true }
    ).populate('ownerId', 'name email');

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    // Keep owner user active flag aligned if needed? Only suspend restaurant so message is clear.
    return res.json({
      success: true,
      message: `Restaurant status updated to ${status}`,
      data: restaurant,
    });
  } catch (err) {
    next(err);
  }
}

async function updateRestaurantSubscription(req, res, next) {
  try {
    const { id } = req.params;
    const { plan, status, billingCycle = 'monthly', enforcementEnabled } = req.body;

    const restaurant = await Restaurant.findById(id);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    const planCfg = getPlanConfig(plan || restaurant.planTier);
    let subscription = await Subscription.findOne({ restaurantId: restaurant._id });
    if (!subscription) {
      subscription = new Subscription({ restaurantId: restaurant._id });
    }

    if (plan) {
      subscription.plan = planCfg.plan;
      subscription.features = planCfg.features;
      subscription.amount = billingCycle === 'yearly' ? planCfg.yearlyPrice : planCfg.monthlyPrice;
      restaurant.planTier = planCfg.plan;
    }
    if (status) subscription.status = status;
    if (billingCycle) subscription.billingCycle = billingCycle;
    if (typeof enforcementEnabled === 'boolean') subscription.enforcementEnabled = enforcementEnabled;

    await Promise.all([subscription.save(), restaurant.save()]);

    return res.json({
      success: true,
      message: 'Subscription updated',
      data: { restaurant, subscription },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getPlatformOverview,
  listRestaurants,
  updateRestaurantStatus,
  updateRestaurantSubscription,
};
