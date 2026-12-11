const mongoose = require('mongoose');

const quizSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      index: true,
    },
    title: {
      type: String,
      required: [true, 'Quiz title is required'],
      trim: true,
      maxlength: 140,
    },
    description: {
      type: String,
      trim: true,
      maxlength: 400,
      default: '',
    },
    category: {
      type: String,
      enum: ['food_trivia', 'indian_food', 'general_knowledge', 'restaurant_special'],
      default: 'food_trivia',
    },
    timeLimitSeconds: {
      type: Number,
      min: 15,
      max: 600,
      default: 90,
    },
    passingScorePercent: {
      type: Number,
      min: 0,
      max: 100,
      default: 60,
    },
    rewardPoints: {
      type: Number,
      min: 0,
      default: 50,
    },
    rewardCouponId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Coupon',
      default: null,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Quiz', quizSchema);
