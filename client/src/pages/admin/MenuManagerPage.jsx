import { useState, useEffect } from 'react';
import { Plus, Trash2, Edit3, Upload, Star, CheckCircle2, XCircle } from 'lucide-react';
import api from '../../services/api';
import { DietaryBadge, SpicyBadge } from '../../components/DietaryBadge';

const EMPTY_DISH = {
  categoryId: '',
  name: '',
  nameHi: '',
  nameMr: '',
  description: '',
  price: '',
  imageUrl: '',
  ingredientsText: '',
  allergensText: '',
  dietaryType: 'veg',
  spicyLevel: 'mild',
  preparationTime: 15,
  isAvailable: true,
  isFeatured: false,
  isBestSeller: false,
  sauces: [],
  addOns: [],
  variants: [],
};

export function MenuManagerPage() {
  const [categories, setCategories] = useState([]);
  const [dishes, setDishes] = useState([]);
  const [selectedCat, setSelectedCat] = useState('');
  const [catName, setCatName] = useState('');
  const [catHi, setCatHi] = useState('');
  const [catMr, setCatMr] = useState('');
  const [editingCat, setEditingCat] = useState(null);

  const [showDishForm, setShowDishForm] = useState(false);
  const [editingDishId, setEditingDishId] = useState(null);
  const [dishForm, setDishForm] = useState(EMPTY_DISH);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');

  const loadMenu = async () => {
    try {
      const [catRes, dishRes] = await Promise.all([api.get('/menu/categories'), api.get('/menu/dishes')]);
      setCategories(catRes.data.data || []);
      setDishes(dishRes.data.data || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadMenu();
  }, []);

  const handleSaveCategory = async (e) => {
    e.preventDefault();
    setError('');
    try {
      const payload = {
        name: catName,
        nameTranslations: { en: catName, hi: catHi, mr: catMr },
      };
      if (editingCat) {
        await api.put(`/menu/categories/${editingCat._id}`, payload);
      } else {
        await api.post('/menu/categories', payload);
      }
      setCatName('');
      setCatHi('');
      setCatMr('');
      setEditingCat(null);
      loadMenu();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteCategory = async (id) => {
    setError('');
    try {
      await api.delete(`/menu/categories/${id}?force=true`);
      loadMenu();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUploadDishPhoto = async (file) => {
    if (!file) return;
    setUploading(true);
    try {
      const fd = new FormData();
      fd.append('image', file);
      fd.append('folder', 'dishes');
      const res = await api.post('/restaurant/upload', fd);
      setDishForm((prev) => ({ ...prev, imageUrl: res.data.data.url }));
    } catch (err) {
      setError(err.message);
    } finally {
      setUploading(false);
    }
  };

  const openAddDish = () => {
    setEditingDishId(null);
    setDishForm({ ...EMPTY_DISH, categoryId: categories[0]?._id || '' });
    setShowDishForm(true);
  };

  const openEditDish = (d) => {
    setEditingDishId(d._id);
    setDishForm({
      categoryId: d.categoryId?._id || d.categoryId || '',
      name: d.name,
      nameHi: d.nameTranslations?.hi || '',
      nameMr: d.nameTranslations?.mr || '',
      description: d.description || '',
      price: d.price,
      imageUrl: d.imageUrl || '',
      ingredientsText: (d.ingredients || []).join(', '),
      allergensText: (d.allergens || []).join(', '),
      dietaryType: d.dietaryType || 'veg',
      spicyLevel: d.spicyLevel || 'mild',
      preparationTime: d.preparationTime || 15,
      isAvailable: d.isAvailable,
      isFeatured: d.isFeatured,
      isBestSeller: d.isBestSeller,
      sauces: d.sauces || [],
      addOns: d.addOns || [],
      variants: d.variants || [],
    });
    setShowDishForm(true);
  };

  const handleSaveDish = async (e) => {
    e.preventDefault();
    setError('');
    const payload = {
      categoryId: dishForm.categoryId,
      name: dishForm.name,
      nameTranslations: { en: dishForm.name, hi: dishForm.nameHi, mr: dishForm.nameMr },
      description: dishForm.description,
      price: Number(dishForm.price),
      imageUrl: dishForm.imageUrl,
      ingredients: dishForm.ingredientsText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      allergens: dishForm.allergensText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean),
      dietaryType: dishForm.dietaryType,
      spicyLevel: dishForm.spicyLevel,
      preparationTime: Number(dishForm.preparationTime) || 15,
      isAvailable: dishForm.isAvailable,
      isFeatured: dishForm.isFeatured,
      isBestSeller: dishForm.isBestSeller,
      sauces: dishForm.sauces.filter((s) => s.name.trim()),
      addOns: dishForm.addOns.filter((a) => a.name.trim()),
      variants: dishForm.variants.filter((v) => v.name.trim()),
    };

    try {
      if (editingDishId) {
        await api.put(`/menu/dishes/${editingDishId}`, payload);
      } else {
        await api.post('/menu/dishes', payload);
      }
      setShowDishForm(false);
      loadMenu();
    } catch (err) {
      setError(err.message);
    }
  };

  const toggleAvailability = async (dish) => {
    await api.put(`/menu/dishes/${dish._id}`, { isAvailable: !dish.isAvailable });
    loadMenu();
  };

  const handleDeleteDish = async (id) => {
    await api.delete(`/menu/dishes/${id}`);
    loadMenu();
  };

  const addOptionRow = (field) => {
    setDishForm((prev) => ({
      ...prev,
      [field]: [...prev[field], { name: '', price: 0 }],
    }));
  };

  const updateOptionRow = (field, idx, key, val) => {
    setDishForm((prev) => {
      const list = [...prev[field]];
      list[idx] = { ...list[idx], [key]: key === 'price' ? Number(val) : val };
      return { ...prev, [field]: list };
    });
  };

  const visibleDishes = selectedCat
    ? dishes.filter((d) => (d.categoryId?._id || d.categoryId) === selectedCat)
    : dishes;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Food Menu Management</h2>
          <p className="text-sm text-slate-500">Manage categories, dishes, multilingual labels, variants & sauces.</p>
        </div>
        <button
          type="button"
          disabled={categories.length === 0}
          onClick={openAddDish}
          className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-orange-700 disabled:opacity-50"
        >
          <Plus className="h-4 w-4" /> Add Dish
        </button>
      </div>

      {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-700">{error}</div>}

      {/* Categories Panel */}
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <h3 className="text-base font-bold text-slate-900">Menu Categories</h3>
        <form onSubmit={handleSaveCategory} className="grid gap-3 sm:grid-cols-4">
          <input
            required
            value={catName}
            onChange={(e) => setCatName(e.target.value)}
            placeholder="Category Name (EN)"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            value={catHi}
            onChange={(e) => setCatHi(e.target.value)}
            placeholder="Hindi (हिंदी) optional"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            value={catMr}
            onChange={(e) => setCatMr(e.target.value)}
            placeholder="Marathi (मराठी) optional"
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800">
            {editingCat ? 'Update Category' : 'Add Category'}
          </button>
        </form>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setSelectedCat('')}
            className={`rounded-full px-3.5 py-1.5 text-xs font-semibold ${
              selectedCat === '' ? 'bg-orange-600 text-white' : 'bg-slate-100 text-slate-700'
            }`}
          >
            All ({dishes.length})
          </button>
          {categories.map((cat) => (
            <div
              key={cat._id}
              className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-semibold ${
                selectedCat === cat._id ? 'border-orange-600 bg-orange-50 text-orange-800' : 'border-slate-200 bg-white text-slate-700'
              }`}
            >
              <button type="button" onClick={() => setSelectedCat(cat._id)}>
                {cat.name} ({cat.dishCount || 0})
              </button>
              <button
                type="button"
                onClick={() => {
                  setEditingCat(cat);
                  setCatName(cat.name);
                  setCatHi(cat.nameTranslations?.hi || '');
                  setCatMr(cat.nameTranslations?.mr || '');
                }}
                className="text-slate-400 hover:text-slate-700"
              >
                <Edit3 className="h-3 w-3" />
              </button>
              <button type="button" onClick={() => handleDeleteCategory(cat._id)} className="text-slate-400 hover:text-rose-600">
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
        </div>
      </div>

      {/* Dish List */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {visibleDishes.map((dish) => (
          <div key={dish._id} className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-sm flex flex-col">
            <div className="relative h-40 bg-slate-100">
              {dish.imageUrl ? (
                <img src={dish.imageUrl} alt={dish.name} className="h-full w-full object-cover" />
              ) : (
                <div className="flex h-full items-center justify-center text-xs text-slate-400">No Photo</div>
              )}
              <div className="absolute top-2 left-2 flex gap-1.5">
                {dish.isFeatured && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-amber-500 px-2 py-0.5 text-[10px] font-bold text-white">
                    <Star className="h-3 w-3" /> Featured
                  </span>
                )}
              </div>
              <button
                type="button"
                onClick={() => toggleAvailability(dish)}
                className={`absolute top-2 right-2 inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold shadow ${
                  dish.isAvailable ? 'bg-emerald-600 text-white' : 'bg-rose-600 text-white'
                }`}
              >
                {dish.isAvailable ? <CheckCircle2 className="h-3 w-3" /> : <XCircle className="h-3 w-3" />}
                {dish.isAvailable ? 'Available' : 'Sold Out'}
              </button>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-between space-y-3">
              <div>
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <DietaryBadge type={dish.dietaryType} />
                    <SpicyBadge level={dish.spicyLevel} />
                  </div>
                  <span className="text-base font-bold text-slate-900">₹{dish.price}</span>
                </div>
                <h4 className="mt-1.5 font-bold text-slate-900">{dish.name}</h4>
                <p className="text-xs text-slate-500 line-clamp-2 mt-0.5">{dish.description}</p>
              </div>

              <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
                <span className="text-slate-500">{dish.categoryId?.name || 'Category'} · {dish.preparationTime}m</span>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => openEditDish(dish)}
                    className="rounded-lg border border-slate-200 px-2.5 py-1 font-semibold text-slate-700 hover:bg-slate-50"
                  >
                    Edit
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDeleteDish(dish._id)}
                    className="rounded-lg border border-rose-200 px-2.5 py-1 font-semibold text-rose-600 hover:bg-rose-50"
                  >
                    Delete
                  </button>
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Add/Edit Dish Modal */}
      {showDishForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4">
          <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto rounded-2xl bg-white p-6 shadow-2xl">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
              <h3 className="text-lg font-bold text-slate-900">{editingDishId ? 'Edit Dish' : 'Add New Dish'}</h3>
              <button type="button" onClick={() => setShowDishForm(false)} className="text-sm font-semibold text-slate-500">
                Close
              </button>
            </div>

            <form onSubmit={handleSaveDish} className="space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Category</label>
                  <select
                    required
                    value={dishForm.categoryId}
                    onChange={(e) => setDishForm({ ...dishForm, categoryId: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  >
                    {categories.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1">Base Price (₹)</label>
                  <input
                    type="number"
                    required
                    min={0}
                    value={dishForm.price}
                    onChange={(e) => setDishForm({ ...dishForm, price: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                  />
                </div>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <input
                  required
                  placeholder="Dish Name (EN)"
                  value={dishForm.name}
                  onChange={(e) => setDishForm({ ...dishForm, name: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Hindi Name (optional)"
                  value={dishForm.nameHi}
                  onChange={(e) => setDishForm({ ...dishForm, nameHi: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Marathi Name (optional)"
                  value={dishForm.nameMr}
                  onChange={(e) => setDishForm({ ...dishForm, nameMr: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <textarea
                rows={2}
                placeholder="Dish description..."
                value={dishForm.description}
                onChange={(e) => setDishForm({ ...dishForm, description: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />

              <div className="flex flex-wrap items-center gap-3">
                <input
                  placeholder="Photo URL or upload via Cloudinary"
                  value={dishForm.imageUrl}
                  onChange={(e) => setDishForm({ ...dishForm, imageUrl: e.target.value })}
                  className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold">
                  <Upload className="h-4 w-4" /> {uploading ? 'Uploading...' : 'Upload Photo'}
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUploadDishPhoto(e.target.files[0])} />
                </label>
              </div>

              <div className="grid gap-3 sm:grid-cols-3">
                <select
                  value={dishForm.dietaryType}
                  onChange={(e) => setDishForm({ ...dishForm, dietaryType: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="veg">Veg</option>
                  <option value="non-veg">Non-Veg</option>
                  <option value="egg">Egg</option>
                  <option value="vegan">Vegan</option>
                </select>
                <select
                  value={dishForm.spicyLevel}
                  onChange={(e) => setDishForm({ ...dishForm, spicyLevel: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  <option value="none">No Spice</option>
                  <option value="mild">Mild</option>
                  <option value="medium">Medium</option>
                  <option value="hot">Hot</option>
                  <option value="extra-hot">Extra Hot</option>
                </select>
                <input
                  type="number"
                  min={1}
                  placeholder="Prep time (mins)"
                  value={dishForm.preparationTime}
                  onChange={(e) => setDishForm({ ...dishForm, preparationTime: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  placeholder="Ingredients (comma-separated)"
                  value={dishForm.ingredientsText}
                  onChange={(e) => setDishForm({ ...dishForm, ingredientsText: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <input
                  placeholder="Allergens (e.g., Dairy, Peanuts)"
                  value={dishForm.allergensText}
                  onChange={(e) => setDishForm({ ...dishForm, allergensText: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>

              {/* Variants, Add-ons, Sauces */}
              {['variants', 'addOns', 'sauces'].map((optKey) => (
                <div key={optKey} className="rounded-xl border border-slate-200 p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase text-slate-600">{optKey}</span>
                    <button
                      type="button"
                      onClick={() => addOptionRow(optKey)}
                      className="text-xs font-semibold text-orange-600 hover:underline"
                    >
                      + Add Option
                    </button>
                  </div>
                  {dishForm[optKey].map((row, idx) => (
                    <div key={idx} className="flex gap-2">
                      <input
                        placeholder="Option Name"
                        value={row.name}
                        onChange={(e) => updateOptionRow(optKey, idx, 'name', e.target.value)}
                        className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                      <input
                        type="number"
                        placeholder="Price"
                        value={row.price}
                        onChange={(e) => updateOptionRow(optKey, idx, 'price', e.target.value)}
                        className="w-24 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs"
                      />
                    </div>
                  ))}
                </div>
              ))}

              <div className="flex flex-wrap gap-4 text-xs font-semibold text-slate-700">
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={dishForm.isAvailable}
                    onChange={(e) => setDishForm({ ...dishForm, isAvailable: e.target.checked })}
                  />
                  Available
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={dishForm.isFeatured}
                    onChange={(e) => setDishForm({ ...dishForm, isFeatured: e.target.checked })}
                  />
                  Featured Dish
                </label>
                <label className="flex items-center gap-1.5">
                  <input
                    type="checkbox"
                    checked={dishForm.isBestSeller}
                    onChange={(e) => setDishForm({ ...dishForm, isBestSeller: e.target.checked })}
                  />
                  Best Seller
                </label>
              </div>

              <button
                type="submit"
                className="w-full rounded-xl bg-orange-600 py-3 text-sm font-bold text-white hover:bg-orange-700"
              >
                {editingDishId ? 'Update Dish' : 'Create Dish'}
              </button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
