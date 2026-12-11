const crypto = require('crypto');
const { getEnv } = require('../config/env');

const PLAN_CATALOG = {
  FREE: {
    plan: 'FREE',
    name: 'Free Starter',
    monthlyPrice: 0,
    yearlyPrice: 0,
    currency: 'INR',
    description: 'Ideal for single-outlet cafes getting started with QR menus.',
    features: {
      maxMenuItems: 25,
      maxTables: 10,
      whatsappOrdering: true,
      quizGames: false,
      touristInfo: false,
      customBranding: false,
      advancedAnalytics: false,
    },
    highlights: [
      '1 restaurant outlet',
      'Up to 25 menu items',
      'Basic QR menu & WhatsApp ordering',
      'Up to 10 tables',
    ],
  },
  BASIC: {
    plan: 'BASIC',
    name: 'Basic Growth',
    monthlyPrice: 999,
    yearlyPrice: 9990,
    currency: 'INR',
    description: 'Built for growing restaurants needing table QR cards and analytics.',
    features: {
      maxMenuItems: 150,
      maxTables: 40,
      whatsappOrdering: true,
      quizGames: true,
      touristInfo: false,
      customBranding: true,
      advancedAnalytics: false,
    },
    highlights: [
      'Up to 150 menu items',
      'Up to 40 tables + PDF QR cards',
      'WhatsApp ordering & order board',
      'Daily revenue & order analytics',
    ],
  },
  PRO: {
    plan: 'PRO',
    name: 'Pro Hospitality',
    monthlyPrice: 2499,
    yearlyPrice: 24990,
    currency: 'INR',
    description: 'Full suite with unlimited dishes, waiting-time quizzes, tourist guide & branding.',
    features: {
      maxMenuItems: 999999,
      maxTables: 999999,
      whatsappOrdering: true,
      quizGames: true,
      touristInfo: true,
      customBranding: true,
      advancedAnalytics: true,
    },
    highlights: [
      'Unlimited menu items & tables',
      'Waiting-time quiz games & rewards',
      'Nearby tourist attractions guide',
      'Custom branding & advanced analytics',
    ],
  },
};

function getPlanConfig(planName) {
  return PLAN_CATALOG[planName] || PLAN_CATALOG.FREE;
}

function createRazorpayCheckoutPayload({ restaurantId, plan, billingCycle }) {
  const cfg = getPlanConfig(plan);
  const amount = billingCycle === 'yearly' ? cfg.yearlyPrice : cfg.monthlyPrice;
  const { razorpay } = getEnv();

  return {
    gateway: 'razorpay',
    configured: Boolean(razorpay.keyId && !razorpay.keyId.includes('placeholder')),
    keyId: razorpay.keyId || 'rzp_test_placeholder',
    orderId: `order_dq_${crypto.randomBytes(6).toString('hex')}`,
    amountPaise: amount * 100,
    amount,
    currency: cfg.currency,
    plan: cfg.plan,
    billingCycle,
    notes: {
      restaurantId: String(restaurantId),
      plan: cfg.plan,
    },
  };
}

function verifyRazorpaySignature({ orderId, paymentId, signature }) {
  const { razorpay } = getEnv();
  if (!razorpay.keySecret || razorpay.keySecret.includes('placeholder')) {
    return false;
  }
  const expected = crypto
    .createHmac('sha256', razorpay.keySecret)
    .update(`${orderId}|${paymentId}`)
    .digest('hex');
  return expected === signature;
}

module.exports = {
  PLAN_CATALOG,
  getPlanConfig,
  createRazorpayCheckoutPayload,
  verifyRazorpaySignature,
};
