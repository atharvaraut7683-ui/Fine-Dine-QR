const crypto = require('crypto');
const { getEnv } = require('../config/env');

/**
 * Generates an unguessable, HMAC-authenticated QR token for a restaurant table.
 * Format: <12-byte random hex>.<16-char hmac signature>
 */
function generateSecureQrToken(restaurantId, tableNumber) {
  const { qrSigningSecret } = getEnv();
  const nonce = crypto.randomBytes(12).toString('hex');
  const payload = `${String(restaurantId)}:${String(tableNumber)}:${nonce}`;
  const sig = crypto
    .createHmac('sha256', qrSigningSecret)
    .update(payload)
    .digest('hex')
    .slice(0, 16);
  return `${nonce}.${sig}`;
}

function isValidQrTokenFormat(token) {
  return typeof token === 'string' && /^[a-f0-9]{24}\.[a-f0-9]{16}$/.test(token);
}

module.exports = {
  generateSecureQrToken,
  isValidQrTokenFormat,
};
