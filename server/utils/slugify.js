const Restaurant = require('../models/Restaurant');

function createSlugBase(name) {
  return String(name || 'restaurant')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '') || 'restaurant';
}

async function generateUniqueSlug(name, preferredSlug = '') {
  const base = createSlugBase(preferredSlug || name);
  let candidate = base;
  let counter = 1;

  while (await Restaurant.exists({ slug: candidate })) {
    counter += 1;
    candidate = `${base}-${counter}`;
  }
  return candidate;
}

module.exports = {
  createSlugBase,
  generateUniqueSlug,
};
