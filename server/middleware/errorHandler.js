function notFound(req, res) {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

function errorHandler(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error';

  if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid identifier for ${err.path}`;
  } else if (err.code === 11000) {
    statusCode = 409;
    const fields = Object.keys(err.keyPattern || {});
    message = `Duplicate value for ${fields.join(', ') || 'unique field'}`;
  } else if (err.name === 'ValidationError') {
    statusCode = 400;
    const first = Object.values(err.errors || {})[0];
    message = first ? first.message : 'Validation failed';
  } else if (err.name === 'MulterError') {
    statusCode = 400;
    message = err.message || 'File upload error';
  }

  if (process.env.NODE_ENV !== 'test' && statusCode >= 500) {
    console.error('[DineQR Error]', err);
  }

  res.status(statusCode).json({
    success: false,
    message,
  });
}

module.exports = {
  notFound,
  errorHandler,
};
