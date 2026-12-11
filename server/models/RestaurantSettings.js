const mongoose = require('mongoose');

const restaurantSettingsSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      unique: true,
      index: true,
    },
    currency: {
      type: String,
      default: 'INR',
      uppercase: true,
      trim: true,
    },
    currencySymbol: {
      type: String,
      default: '₹',
      trim: true,
    },
    gstEnabled: {
      type: Boolean,
      default: true,
    },
    gstPercentage: {
      type: Number,
      default: 5,
      min: 0,
      max: 50,
    },
    gstNumber: {
      type: String,
      trim: true,
      default: '',
    },
    themeColors: {
      primary: { type: String, default: '#ea580c' },
      secondary: { type: String, default: '#1e293b' },
      accent: { type: String, default: '#f59e0b' },
      background: { type: String, default: '#f8fafc' },
    },
    defaultLanguage: {
      type: String,
      enum: ['en', 'hi', 'mr'],
      default: 'en',
    },
    supportedLanguages: {
      type: [String],
      default: ['en', 'hi', 'mr'],
    },
    whatsappConfig: {
      mode: {
        type: String,
        enum: ['click_to_chat', 'cloud_api'],
        default: 'click_to_chat',
      },
      cloudApiEnabled: { type: Boolean, default: false },
      phoneNumberId: { type: String, default: '' },
      businessAccountId: { type: String, default: '' },
    },
    loyaltyConfig: {
      enabled: { type: Boolean, default: true },
      pointsPer100Spent: { type: Number, default: 10 },
      pointValueInCurrency: { type: Number, default: 1 },
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('RestaurantSettings', restaurantSettingsSchema);
