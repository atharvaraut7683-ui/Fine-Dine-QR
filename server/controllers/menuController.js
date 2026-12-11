const MenuCategory = require('../models/MenuCategory');
const Dish = require('../models/Dish');

async function listCategories(req, res, next) {
  try {
    const categories = await MenuCategory.find({ restaurantId: req.restaurantId })
      .sort({ sortOrder: 1, createdAt: 1 })
      .lean();

    const dishCounts = await Dish.aggregate([
      { $match: { restaurantId: req.restaurantId } },
      { $group: { _id: '$categoryId', count: { $sum: 1 } } },
    ]);
    const countMap = new Map(dishCounts.map((d) => [String(d._id), d.count]));

    const enriched = categories.map((cat) => ({
      ...cat,
      dishCount: countMap.get(String(cat._id)) || 0,
    }));

    return res.json({ success: true, data: enriched });
  } catch (err) {
    next(err);
  }
}

async function createCategory(req, res, next) {
  try {
    const { name, nameTranslations, description, imageUrl, sortOrder, isActive } = req.body;
    const category = await MenuCategory.create({
      restaurantId: req.restaurantId,
      name: String(name).trim(),
      nameTranslations: nameTranslations || { en: name, hi: '', mr: '' },
      description: description || '',
      imageUrl: imageUrl || '',
      sortOrder: Number(sortOrder) || 0,
      isActive: typeof isActive === 'boolean' ? isActive : true,
    });

    return res.status(201).json({ success: true, data: category });
  } catch (err) {
    next(err);
  }
}

async function updateCategory(req, res, next) {
  try {
    const { id } = req.params;
    const { name, nameTranslations, description, imageUrl, sortOrder, isActive } = req.body;

    const category = await MenuCategory.findOne({ _id: id, restaurantId: req.restaurantId });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    if (name !== undefined) category.name = String(name).trim();
    if (nameTranslations !== undefined) category.nameTranslations = nameTranslations;
    if (description !== undefined) category.description = String(description).trim();
    if (imageUrl !== undefined) category.imageUrl = String(imageUrl).trim();
    if (sortOrder !== undefined) category.sortOrder = Number(sortOrder) || 0;
    if (typeof isActive === 'boolean') category.isActive = isActive;

    await category.save();
    return res.json({ success: true, data: category });
  } catch (err) {
    next(err);
  }
}

async function deleteCategory(req, res, next) {
  try {
    const { id } = req.params;
    const category = await MenuCategory.findOne({ _id: id, restaurantId: req.restaurantId });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found' });
    }

    const linkedDishes = await Dish.countDocuments({ restaurantId: req.restaurantId, categoryId: id });
    if (linkedDishes > 0 && req.query.force !== 'true') {
      return res.status(400).json({
        success: false,
        message: `Category has ${linkedDishes} dish(es). Remove or move dishes first, or pass force=true.`,
      });
    }

    if (linkedDishes > 0 && req.query.force === 'true') {
      await Dish.deleteMany({ restaurantId: req.restaurantId, categoryId: id });
    }

    await category.deleteOne();
    return res.json({ success: true, message: 'Category deleted' });
  } catch (err) {
    next(err);
  }
}

async function listDishes(req, res, next) {
  try {
    const { categoryId, search, dietaryType, isAvailable } = req.query;
    const query = { restaurantId: req.restaurantId };

    if (categoryId) query.categoryId = categoryId;
    if (dietaryType) query.dietaryType = dietaryType;
    if (isAvailable === 'true') query.isAvailable = true;
    if (isAvailable === 'false') query.isAvailable = false;
    if (search) {
      const regex = new RegExp(String(search).trim(), 'i');
      query.$or = [{ name: regex }, { description: regex }, { ingredients: regex }];
    }

    const dishes = await Dish.find(query)
      .populate('categoryId', 'name')
      .sort({ isFeatured: -1, createdAt: -1 })
      .lean();

    return res.json({ success: true, data: dishes });
  } catch (err) {
    next(err);
  }
}

async function createDish(req, res, next) {
  try {
    const {
      categoryId,
      name,
      nameTranslations,
      description,
      descriptionTranslations,
      price,
      imageUrl,
      ingredients,
      dietaryType,
      spicyLevel,
      preparationTime,
      isAvailable,
      isFeatured,
      isBestSeller,
      allergens,
      sauces,
      addOns,
      variants,
    } = req.body;

    // Ensure category belongs to this tenant
    const category = await MenuCategory.findOne({ _id: categoryId, restaurantId: req.restaurantId });
    if (!category) {
      return res.status(404).json({ success: false, message: 'Category not found in your restaurant' });
    }

    const dish = await Dish.create({
      restaurantId: req.restaurantId,
      categoryId: category._id,
      name: String(name).trim(),
      nameTranslations: nameTranslations || { en: name, hi: '', mr: '' },
      description: description || '',
      descriptionTranslations: descriptionTranslations || { en: description || '', hi: '', mr: '' },
      price: Number(price),
      imageUrl: imageUrl || '',
      ingredients: Array.isArray(ingredients) ? ingredients : [],
      dietaryType: dietaryType || 'veg',
      spicyLevel: spicyLevel || 'mild',
      preparationTime: Number(preparationTime) || 15,
      isAvailable: typeof isAvailable === 'boolean' ? isAvailable : true,
      isFeatured: Boolean(isFeatured),
      isBestSeller: Boolean(isBestSeller),
      allergens: Array.isArray(allergens) ? allergens : [],
      sauces: Array.isArray(sauces) ? sauces : [],
      addOns: Array.isArray(addOns) ? addOns : [],
      variants: Array.isArray(variants) ? variants : [],
    });

    return res.status(201).json({ success: true, data: dish });
  } catch (err) {
    next(err);
  }
}

async function updateDish(req, res, next) {
  try {
    const { id } = req.params;
    const dish = await Dish.findOne({ _id: id, restaurantId: req.restaurantId });
    if (!dish) {
      return res.status(404).json({ success: false, message: 'Dish not found' });
    }

    if (req.body.categoryId) {
      const cat = await MenuCategory.findOne({ _id: req.body.categoryId, restaurantId: req.restaurantId });
      if (!cat) {
        return res.status(404).json({ success: false, message: 'Target category not found in your restaurant' });
      }
      dish.categoryId = cat._id;
    }

    const updatableFields = [
      'name',
      'nameTranslations',
      'description',
      'descriptionTranslations',
      'imageUrl',
      'ingredients',
      'dietaryType',
      'spicyLevel',
      'isAvailable',
      'isFeatured',
      'isBestSeller',
      'allergens',
      'sauces',
      'addOns',
      'variants',
    ];

    updatableFields.forEach((field) => {
      if (req.body[field] !== undefined) {
        dish[field] = req.body[field];
      }
    });

    if (req.body.price !== undefined) dish.price = Number(req.body.price);
    if (req.body.preparationTime !== undefined) dish.preparationTime = Number(req.body.preparationTime);

    await dish.save();
    return res.json({ success: true, data: dish });
  } catch (err) {
    next(err);
  }
}

async function deleteDish(req, res, next) {
  try {
    const { id } = req.params;
    const dish = await Dish.findOneAndDelete({ _id: id, restaurantId: req.restaurantId });
    if (!dish) {
      return res.status(404).json({ success: false, message: 'Dish not found' });
    }
    return res.json({ success: true, message: 'Dish deleted' });
  } catch (err) {
    next(err);
  }
}

module.exports = {
  listCategories,
  createCategory,
  updateCategory,
  deleteCategory,
  listDishes,
  createDish,
  updateDish,
  deleteDish,
};
