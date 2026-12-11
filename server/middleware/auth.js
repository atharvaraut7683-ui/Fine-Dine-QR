const { verifyToken } = require('../utils/jwt');
const User = require('../models/User');
const Restaurant = require('../models/Restaurant');

async function protect(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ success: false, message: 'Authentication required' });
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication token missing' });
    }

    const decoded = verifyToken(token);
    const user = await User.findById(decoded.userId).lean();
    if (!user || !user.isActive) {
      return res.status(401).json({ success: false, message: 'Account inactive or not found' });
    }

    if (user.role !== 'super_admin') {
      if (!user.restaurantId) {
        return res.status(403).json({ success: false, message: 'No restaurant linked to this account' });
      }
      const restaurant = await Restaurant.findById(user.restaurantId).select('status slug name').lean();
      if (!restaurant) {
        return res.status(404).json({ success: false, message: 'Linked restaurant not found' });
      }
      if (restaurant.status === 'suspended') {
        return res.status(403).json({
          success: false,
          message: 'Restaurant account is suspended. Please contact DineQR support.',
        });
      }
      req.restaurant = restaurant;
    }

    req.user = user;
    next();
  } catch (err) {
    return res.status(401).json({ success: false, message: 'Invalid or expired authentication token' });
  }
}

function authorize(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user || !allowedRoles.includes(req.user.role)) {
      return res.status(403).json({ success: false, message: 'Forbidden: insufficient permissions' });
    }
    next();
  };
}

/**
 * Enforces strict multi-tenant isolation.
 * Always derives tenant scope from authenticated JWT/user record,
 * ignoring any client-supplied restaurantId in body, params, or query.
 */
function tenantScope(req, res, next) {
  if (!req.user) {
    return res.status(401).json({ success: false, message: 'Authentication required' });
  }
  if (req.user.role === 'super_admin') {
    return res.status(403).json({
      success: false,
      message: 'Super admins must use platform management endpoints',
    });
  }
  if (!req.user.restaurantId) {
    return res.status(403).json({ success: false, message: 'Tenant context missing' });
  }
  req.restaurantId = req.user.restaurantId;
  next();
}

module.exports = {
  protect,
  authorize,
  tenantScope,
};
