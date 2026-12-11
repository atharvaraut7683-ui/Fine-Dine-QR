const mongoose = require('mongoose');

const optionItemSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    price: { type: Number, required: true, min: 0, default: 0 },
  },
  { _id: false }
);

const dishSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    categoryId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'MenuCategory',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Dish name is required'],
      trim: true,
      maxlength: 120,
    },
    nameTranslations: {
      en: { type: String, trim: true, default: '' },
      hi: { type: String, trim: true, default: '' },
      mr: { type: String, trim: true, default: '' },
    },
    description: {
      type: String,
      trim: true,
      maxlength: 500,
      default: '',
    },
    descriptionTranslations: {
      en: { type: String, trim: true, default: '' },
      hi: { type: String, trim: true, default: '' },
      mr: { type: String, trim: true, default: '' },
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: 0,
    },
    imageUrl: {
      type: String,
      default: '',
    },
    ingredients: {
      type: [String],
      default: [],
    },
    dietaryType: {
      type: String,
      enum: ['veg', 'non-veg', 'egg', 'vegan'],
      default: 'veg',
    },
    spicyLevel: {
      type: String,
      enum: ['none', 'mild', 'medium', 'hot', 'extra-hot'],
      default: 'mild',
    },
    preparationTime: {
      type: Number,
      min: 1,
      max: 180,
      default: 15,
    },
    isAvailable: {
      type: Boolean,
      default: true,
      index: true,
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isBestSeller: {
      type: Boolean,
      default: false,
    },
    allergens: {
      type: [String],
      default: [],
    },
    sauces: {
      type: [optionItemSchema],
      default: [],
    },
    addOns: {
      type: [optionItemSchema],
      default: [],
    },
    variants: {
      type: [optionItemSchema],
      default: [],
    },
    orderCount: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

dishSchema.index({ restaurantId: 1, categoryId: 1, isAvailable: 1 });

module.exports = mongoose.model('Dish', dishSchema);
