const Restaurant = require('../models/Restaurant');
const RestaurantSettings = require('../models/RestaurantSettings');
const MenuCategory = require('../models/MenuCategory');
const Table = require('../models/Table');
const Dish = require('../models/Dish');
const { createSlugBase } = require('../utils/slugify');
const { uploadImageBuffer } = require('../services/cloudinaryService');

async function getMyRestaurant(req, res, next) {
  try {
    const [restaurant, settings, categoryCount, dishCount, tableCount] = await Promise.all([
      Restaurant.findById(req.restaurantId),
      RestaurantSettings.findOne({ restaurantId: req.restaurantId }),
      MenuCategory.countDocuments({ restaurantId: req.restaurantId }),
      Dish.countDocuments({ restaurantId: req.restaurantId }),
      Table.countDocuments({ restaurantId: req.restaurantId }),
    ]);

    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    return res.json({
      success: true,
      data: {
        restaurant,
        settings,
        readiness: {
          hasBasicInfo: Boolean(restaurant.name && restaurant.slug),
          hasBranding: Boolean(restaurant.logoUrl || restaurant.coverImageUrl),
          hasAddress: Boolean(restaurant.address?.city || restaurant.address?.street),
          hasWhatsapp: Boolean(restaurant.whatsappNumber),
          categoryCount,
          dishCount,
          tableCount,
          isPublished: restaurant.isPublished,
        },
      },
    });
  } catch (err) {
    next(err);
  }
}

async function updateMyRestaurant(req, res, next) {
  try {
    const restaurant = await Restaurant.findById(req.restaurantId);
    if (!restaurant) {
      return res.status(404).json({ success: false, message: 'Restaurant not found' });
    }

    const {
      name,
      slug,
      description,
      cuisineTypes,
      logoUrl,
      coverImageUrl,
      address,
      contactNumber,
      whatsappNumber,
      isPublished,
      onboardingStep,
      settings: settingsPayload,
    } = req.body;

    if (name !== undefined) restaurant.name = String(name).trim();
    if (description !== undefined) restaurant.description = String(description).trim();
    if (Array.isArray(cuisineTypes)) restaurant.cuisineTypes = cuisineTypes;
    if (logoUrl !== undefined) restaurant.logoUrl = String(logoUrl).trim();
    if (coverImageUrl !== undefined) restaurant.coverImageUrl = String(coverImageUrl).trim();
    if (contactNumber !== undefined) restaurant.contactNumber = String(contactNumber).trim();
    if (whatsappNumber !== undefined) restaurant.whatsappNumber = String(whatsappNumber).trim();
    if (typeof isPublished === 'boolean') restaurant.isPublished = isPublished;
    if (typeof onboardingStep === 'number' && onboardingStep >= 1 && onboardingStep <= 8) {
      restaurant.onboardingStep = Math.max(restaurant.onboardingStep, onboardingStep);
    }

    if (address && typeof address === 'object') {
      restaurant.address = {
        street: address.street ?? restaurant.address.street,
        city: address.city ?? restaurant.address.city,
        state: address.state ?? restaurant.address.state,
        postalCode: address.postalCode ?? restaurant.address.postalCode,
        country: address.country ?? restaurant.address.country,
        googleMapsUrl: address.googleMapsUrl ?? restaurant.address.googleMapsUrl,
      };
    }

    if (slug && slug !== restaurant.slug) {
      const normalizedSlug = createSlugBase(slug);
      const conflict = await Restaurant.exists({ slug: normalizedSlug, _id: { $ne: restaurant._id } });
      if (conflict) {
        return res.status(409).json({ success: false, message: 'This menu URL slug is already taken' });
      }
      restaurant.slug = normalizedSlug;
    }

    await restaurant.save();

    let settings = await RestaurantSettings.findOne({ restaurantId: req.restaurantId });
    if (settings && settingsPayload && typeof settingsPayload === 'object') {
      if (settingsPayload.currency) settings.currency = String(settingsPayload.currency).toUpperCase();
      if (settingsPayload.currencySymbol) settings.currencySymbol = String(settingsPayload.currencySymbol);
      if (typeof settingsPayload.gstEnabled === 'boolean') settings.gstEnabled = settingsPayload.gstEnabled;
      if (settingsPayload.gstPercentage !== undefined) {
        settings.gstPercentage = Math.min(50, Math.max(0, Number(settingsPayload.gstPercentage) || 0));
      }
      if (settingsPayload.gstNumber !== undefined) settings.gstNumber = String(settingsPayload.gstNumber).trim();
      if (settingsPayload.defaultLanguage) settings.defaultLanguage = settingsPayload.defaultLanguage;
      if (Array.isArray(settingsPayload.supportedLanguages)) {
        settings.supportedLanguages = settingsPayload.supportedLanguages;
      }
      if (settingsPayload.themeColors && typeof settingsPayload.themeColors === 'object') {
        settings.themeColors = {
          primary: settingsPayload.themeColors.primary || settings.themeColors.primary,
          secondary: settingsPayload.themeColors.secondary || settings.themeColors.secondary,
          accent: settingsPayload.themeColors.accent || settings.themeColors.accent,
          background: settingsPayload.themeColors.background || settings.themeColors.background,
        };
      }
      if (settingsPayload.loyaltyConfig && typeof settingsPayload.loyaltyConfig === 'object') {
        settings.loyaltyConfig = {
          enabled:
            typeof settingsPayload.loyaltyConfig.enabled === 'boolean'
              ? settingsPayload.loyaltyConfig.enabled
              : settings.loyaltyConfig.enabled,
          pointsPer100Spent:
            Number(settingsPayload.loyaltyConfig.pointsPer100Spent) || settings.loyaltyConfig.pointsPer100Spent,
          pointValueInCurrency:
            Number(settingsPayload.loyaltyConfig.pointValueInCurrency) ||
            settings.loyaltyConfig.pointValueInCurrency,
        };
      }
      await settings.save();
    }

    return res.json({
      success: true,
      message: 'Restaurant settings saved',
      data: { restaurant, settings },
    });
  } catch (err) {
    next(err);
  }
}

async function uploadMedia(req, res, next) {
  try {
    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No image file provided' });
    }

    const folder = `dineqr/${String(req.restaurantId)}/${req.body.folder || 'general'}`;
    const result = await uploadImageBuffer(req.file.buffer, req.file.mimetype, folder);

    return res.status(201).json({
      success: true,
      data: result,
    });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  getMyRestaurant,
  updateMyRestaurant,
  uploadMedia,
};
