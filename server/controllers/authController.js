const User = require('../models/User');
const Restaurant = require('../models/Restaurant');
const RestaurantSettings = require('../models/RestaurantSettings');
const Subscription = require('../models/Subscription');
const { signToken } = require('../utils/jwt');
const { generateUniqueSlug } = require('../utils/slugify');
const { getPlanConfig } = require('../services/subscriptionService');

async function register(req, res, next) {
  try {
    const { ownerName, email, password, phone, restaurantName, preferredSlug, whatsappNumber } = req.body;

    const existingUser = await User.findOne({ email: email.toLowerCase().trim() });
    if (existingUser) {
      return res.status(409).json({ success: false, message: 'An account with this email already exists' });
    }

    const passwordHash = await User.hashPassword(password);
    const slug = await generateUniqueSlug(restaurantName, preferredSlug);

    const user = await User.create({
      name: ownerName.trim(),
      email: email.toLowerCase().trim(),
      passwordHash,
      role: 'restaurant_admin',
      phone: phone || '',
    });

    const restaurant = await Restaurant.create({
      name: restaurantName.trim(),
      slug,
      ownerId: user._id,
      contactNumber: phone || '',
      whatsappNumber: whatsappNumber || phone || '',
      onboardingStep: 2,
      status: 'active',
      isPublished: false,
      planTier: 'FREE',
    });

    const freePlan = getPlanConfig('FREE');
    const [settings, subscription] = await Promise.all([
      RestaurantSettings.create({
        restaurantId: restaurant._id,
      }),
      Subscription.create({
        restaurantId: restaurant._id,
        plan: 'FREE',
        status: 'active',
        amount: 0,
        features: freePlan.features,
      }),
    ]);

    user.restaurantId = restaurant._id;
    restaurant.subscriptionId = subscription._id;
    await Promise.all([user.save(), restaurant.save()]);

    const token = signToken({
      userId: user._id,
      role: user.role,
      restaurantId: restaurant._id,
    });

    return res.status(201).json({
      success: true,
      message: 'Restaurant account created successfully',
      data: {
        token,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          restaurantId: user.restaurantId,
        },
        restaurant,
        settings,
        subscription,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+passwordHash');
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    if (!user.isActive) {
      return res.status(403).json({ success: false, message: 'Account is disabled' });
    }

    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: 'Invalid email or password' });
    }

    let restaurant = null;
    let settings = null;
    if (user.role !== 'super_admin' && user.restaurantId) {
      restaurant = await Restaurant.findById(user.restaurantId);
      if (restaurant && restaurant.status === 'suspended') {
        return res.status(403).json({
          success: false,
          message: 'Your restaurant account has been suspended. Please contact support.',
        });
      }
      settings = await RestaurantSettings.findOne({ restaurantId: user.restaurantId });
    }

    user.lastLoginAt = new Date();
    await user.save();

    const token = signToken({
      userId: user._id,
      role: user.role,
      restaurantId: user.restaurantId || null,
    });

    return res.json({
      success: true,
      data: {
        token,
        user: {
          _id: user._id,
          name: user.name,
          email: user.email,
          role: user.role,
          phone: user.phone,
          restaurantId: user.restaurantId,
        },
        restaurant,
        settings,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function getMe(req, res, next) {
  try {
    let restaurant = null;
    let settings = null;
    let subscription = null;

    if (req.user.restaurantId) {
      [restaurant, settings, subscription] = await Promise.all([
        Restaurant.findById(req.user.restaurantId),
        RestaurantSettings.findOne({ restaurantId: req.user.restaurantId }),
        Subscription.findOne({ restaurantId: req.user.restaurantId }),
      ]);
    }

    return res.json({
      success: true,
      data: {
        user: {
          _id: req.user._id,
          name: req.user.name,
          email: req.user.email,
          role: req.user.role,
          phone: req.user.phone,
          restaurantId: req.user.restaurantId,
        },
        restaurant,
        settings,
        subscription,
      },
    });
  } catch (err) {
    next(err);
  }
}

async function updateProfile(req, res, next) {
  try {
    const { name, phone, currentPassword, newPassword } = req.body;
    const user = await User.findById(req.user._id).select('+passwordHash');
    if (!user) {
      return res.status(404).json({ success: false, message: 'User not found' });
    }

    if (name) user.name = name.trim();
    if (phone !== undefined) user.phone = String(phone).trim();

    if (newPassword) {
      if (!currentPassword) {
        return res.status(400).json({ success: false, message: 'Current password is required to change password' });
      }
      const match = await user.comparePassword(currentPassword);
      if (!match) {
        return res.status(400).json({ success: false, message: 'Current password is incorrect' });
      }
      user.passwordHash = await User.hashPassword(newPassword);
    }

    await user.save();
    return res.json({
      success: true,
      message: 'Profile updated',
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        phone: user.phone,
        restaurantId: user.restaurantId,
      },
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  register,
  login,
  getMe,
  updateProfile,
};
