const mongoose = require('mongoose');

const touristPlaceSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    name: {
      type: String,
      required: [true, 'Attraction name is required'],
      trim: true,
      maxlength: 140,
    },
    category: {
      type: String,
      trim: true,
      default: 'Attraction',
    },
    description: {
      type: String,
      trim: true,
      maxlength: 1000,
      default: '',
    },
    photos: {
      type: [String],
      default: [],
    },
    distance: {
      type: String,
      trim: true,
      default: '',
    },
    openingHours: {
      type: String,
      trim: true,
      default: '',
    },
    entryFee: {
      type: String,
      trim: true,
      default: 'Free',
    },
    address: {
      type: String,
      trim: true,
      default: '',
    },
    googleMapsUrl: {
      type: String,
      trim: true,
      default: '',
    },
    contactInfo: {
      type: String,
      trim: true,
      default: '',
    },
    isFeatured: {
      type: Boolean,
      default: false,
    },
    isVerifiedByAdmin: {
      type: Boolean,
      default: true,
    },
    sortOrder: {
      type: Number,
      default: 0,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('TouristPlace', touristPlaceSchema);
