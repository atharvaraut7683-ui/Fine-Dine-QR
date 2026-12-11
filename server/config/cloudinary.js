const cloudinary = require('cloudinary').v2;
const { getEnv } = require('./env');

function configureCloudinary() {
  const { cloudinary: cfg } = getEnv();
  if (cfg.cloudName && cfg.apiKey && cfg.apiSecret) {
    cloudinary.config({
      cloud_name: cfg.cloudName,
      api_key: cfg.apiKey,
      api_secret: cfg.apiSecret,
      secure: true,
    });
    return true;
  }
  return false;
}

module.exports = {
  cloudinary,
  configureCloudinary,
};
