const mongoose = require('mongoose');

const subscriptionSchema = new mongoose.Schema(
  {
    restaurantId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Restaurant',
      required: true,
      unique: true,
      index: true,
    },
    plan: {
      type: String,
      enum: ['FREE', 'BASIC', 'PRO'],
      default: 'FREE',
    },
    status: {
      type: String,
      enum: ['active', 'trialing', 'past_due', 'cancelled'],
      default: 'active',
    },
    billingCycle: {
      type: String,
      enum: ['monthly', 'yearly'],
      default: 'monthly',
    },
    amount: {
      type: Number,
      default: 0,
    },
    currency: {
      type: String,
      default: 'INR',
    },
    startDate: {
      type: Date,
      default: Date.now,
    },
    endDate: {
      type: Date,
      default: null,
    },
    razorpayCustomerId: {
      type: String,
      default: '',
    },
    razorpaySubscriptionId: {
      type: String,
      default: '',
    },
    razorpayOrderId: {
      type: String,
      default: '',
    },
    razorpayPaymentId: {
      type: String,
      default: '',
    },
    features: {
      maxMenuItems: { type: Number, default: 25 },
      maxTables: { type: Number, default: 10 },
      whatsappOrdering: { type: Boolean, default: true },
      quizGames: { type: Boolean, default: false },
      touristInfo: { type: Boolean, default: false },
      customBranding: { type: Boolean, default: false },
      advancedAnalytics: { type: Boolean, default: false },
    },
    enforcementEnabled: {
      type: Boolean,
      default: false, // Core product tested first before paid enforcement
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Subscription', subscriptionSchema);
