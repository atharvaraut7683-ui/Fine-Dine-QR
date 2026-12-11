function sanitizeObject(obj) {
  if (!obj || typeof obj !== 'object') return obj;
  if (Array.isArray(obj)) {
    return obj.map(sanitizeObject);
  }
  const clean = {};
  for (const [key, value] of Object.entries(obj)) {
    // Strip MongoDB operators and dot-notation keys to prevent NoSQL injection
    if (key.startsWith('$') || key.includes('.')) {
      continue;
    }
    clean[key] = sanitizeObject(value);
  }
  return clean;
}

function sanitizeInputMiddleware(req, res, next) {
  if (req.body && typeof req.body === 'object') {
    req.body = sanitizeObject(req.body);
  }
  if (req.params && typeof req.params === 'object') {
    req.params = sanitizeObject(req.params);
  }
  if (req.query && typeof req.query === 'object') {
    const sanitizedQuery = sanitizeObject(req.query);
    Object.keys(req.query).forEach((k) => {
      if (!(k in sanitizedQuery)) {
        delete req.query[k];
      } else {
        req.query[k] = sanitizedQuery[k];
      }
    });
  }
  next();
}

module.exports = {
  sanitizeObject,
  sanitizeInputMiddleware,
};
