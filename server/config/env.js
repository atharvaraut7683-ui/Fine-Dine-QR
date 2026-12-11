const dotenv = require('dotenv');

dotenv.config();

const requiredInProduction = ['MONGODB_URI', 'JWT_SECRET'];

function validateEnv() {
  const missing = requiredInProduction.filter((key) => !process.env[key]);
  if (process.env.NODE_ENV === 'production' && missing.length > 0) {
    throw new Error(`Missing required production environment variables: ${missing.join(', ')}`);
  }

  if (!process.env.JWT_SECRET && process.env.NODE_ENV !== 'test') {
    console.warn('[DineQR] WARNING: JWT_SECRET not set. Using ephemeral dev fallback (do not use in production).');
  }
}

function getEnv() {
  return {
    port: parseInt(process.env.PORT || '5000', 10),
    nodeEnv: process.env.NODE_ENV || 'development',
    mongodbUri: process.env.MONGODB_URI || 'mongodb://127.0.0.1:27017/dineqr',
    jwtSecret: process.env.JWT_SECRET || 'dineqr_dev_only_secret_change_in_prod',
    jwtExpiresIn: process.env.JWT_EXPIRES_IN || '7d',
    qrSigningSecret: process.env.QR_SIGNING_SECRET || process.env.JWT_SECRET || 'dineqr_qr_dev_secret',
    clientUrl: process.env.CLIENT_URL || 'http://localhost:5173',
    cloudinary: {
      cloudName: process.env.CLOUDINARY_CLOUD_NAME || '',
      apiKey: process.env.CLOUDINARY_API_KEY || '',
      apiSecret: process.env.CLOUDINARY_API_SECRET || '',
    },
    razorpay: {
      keyId: process.env.RAZORPAY_KEY_ID || '',
      keySecret: process.env.RAZORPAY_KEY_SECRET || '',
    },
    whatsappCloud: {
      token: process.env.WHATSAPP_CLOUD_API_TOKEN || '',
      phoneNumberId: process.env.WHATSAPP_CLOUD_PHONE_NUMBER_ID || '',
    },
  };
}

module.exports = {
  validateEnv,
  getEnv,
};
