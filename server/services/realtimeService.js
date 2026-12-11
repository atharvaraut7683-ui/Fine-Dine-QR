let ioInstance = null;

function setSocketIO(io) {
  ioInstance = io;
}

function getSocketIO() {
  return ioInstance;
}

/**
 * Emits an event to a specific restaurant room when running in stateful Node mode.
 * In Vercel serverless deployments, ioInstance is null and clients rely on polling/manual refresh.
 */
function emitToRestaurant(restaurantId, eventName, payload) {
  if (!ioInstance || !restaurantId) return false;
  ioInstance.to(`restaurant:${String(restaurantId)}`).emit(eventName, payload);
  return true;
}

module.exports = {
  setSocketIO,
  getSocketIO,
  emitToRestaurant,
};
