import { useState, useEffect, useCallback } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import {
  Search,
  ShoppingBag,
  Clock,
  MapPin,
  Star,
  Tag,
  Gamepad2,
  UtensilsCrossed,
  ExternalLink,
  AlertCircle,
  Globe,
} from 'lucide-react';
import api from '../../services/api';
import { useCart } from '../../context/CartContext';
import { UI_TRANSLATIONS, getTranslated } from '../../utils/i18n';
import { DietaryBadge, SpicyBadge } from '../../components/DietaryBadge';
import { DishDetailModal } from '../../components/DishDetailModal';
import { CartDrawer } from '../../components/CartDrawer';
import { CustomerQuizSection } from '../../components/CustomerQuizSection';

export function CustomerMenuPage() {
  const { slug } = useParams();
  const [searchParams] = useSearchParams();
  const tableTokenParam = searchParams.get('table') || '';

  const { initTenantCart, tableInfo, addItem, itemCount, subtotal } = useCart();

  const [menuData, setMenuData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [lang, setLang] = useState('en');
  const [activeTab, setActiveTab] = useState('menu');
  const [selectedCat, setSelectedCat] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [vegOnly, setVegOnly] = useState(false);

  const [activeDish, setActiveDish] = useState(null);
  const [cartOpen, setCartOpen] = useState(false);
  const [unlockedCoupon, setUnlockedCoupon] = useState('');

  const [reviewForm, setReviewForm] = useState({ customerName: '', rating: 5, comment: '' });
  const [reviewMsg, setReviewMsg] = useState('');

  const loadMenu = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const qs = tableTokenParam ? `?table=${encodeURIComponent(tableTokenParam)}` : '';
      const res = await api.get(`/public/menu/${slug}${qs}`);
      const data = res.data.data;
      setMenuData(data);
      setLang(data.settings?.defaultLanguage || 'en');
      initTenantCart(slug, data.table);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [slug, tableTokenParam, initTenantCart]);

  useEffect(() => {
    loadMenu();
  }, [loadMenu]);

  const handleReviewSubmit = async (e) => {
    e.preventDefault();
    setReviewMsg('');
    try {
      await api.post(`/public/menu/${slug}/reviews`, reviewForm);
      setReviewForm({ customerName: '', rating: 5, comment: '' });
      setReviewMsg('Thank you! Your review has been published.');
      loadMenu();
    } catch (err) {
      setReviewMsg(err.message);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-500">
        Loading digital menu...
      </div>
    );
  }

  if (error || !menuData) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-6 text-center shadow-sm space-y-2">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-500" />
          <h2 className="text-lg font-bold text-slate-900">Menu Unavailable</h2>
          <p className="text-sm text-slate-600">{error || 'Restaurant not found.'}</p>
        </div>
      </div>
    );
  }

  const { restaurant, settings, categories, dishes, coupons, reviews, touristPlaces, quizzes, tableError } = menuData;
  const t = UI_TRANSLATIONS[lang] || UI_TRANSLATIONS.en;
  const currency = settings?.currencySymbol || '₹';

  const filteredDishes = dishes.filter((d) => {
    if (selectedCat !== 'all' && String(d.categoryId) !== selectedCat) return false;
    if (vegOnly && d.dietaryType !== 'veg' && d.dietaryType !== 'vegan') return false;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      const nameMatch = getTranslated(d, 'name', lang).toLowerCase().includes(q) || d.name.toLowerCase().includes(q);
      const ingMatch = (d.ingredients || []).some((ing) => ing.toLowerCase().includes(q));
      if (!nameMatch && !ingMatch) return false;
    }
    return true;
  });

  return (
    <div className="min-h-screen bg-slate-50 pb-28">
      {/* Cover Banner */}
      <div className="relative h-48 sm:h-60 w-full bg-slate-900 overflow-hidden">
        {restaurant.coverImageUrl ? (
          <img src={restaurant.coverImageUrl} alt={restaurant.name} className="h-full w-full object-cover opacity-80" />
        ) : (
          <div className="h-full w-full bg-gradient-to-r from-orange-700 to-amber-600" />
        )}
        <div className="absolute inset-0 bg-gradient-to-t from-slate-950/90 via-slate-950/30 to-transparent" />

        {/* Language Switcher */}
        <div className="absolute top-3 right-3 flex items-center gap-1 rounded-full bg-white/95 px-2.5 py-1 shadow text-xs font-semibold">
          <Globe className="h-3.5 w-3.5 text-orange-600" />
          {['en', 'hi', 'mr'].map((code) => (
            <button
              type="button"
              key={code}
              onClick={() => setLang(code)}
              className={`rounded-full px-2 py-0.5 uppercase ${
                lang === code ? 'bg-orange-600 text-white' : 'text-slate-600 hover:bg-slate-100'
              }`}
            >
              {code === 'en' ? 'EN' : code === 'hi' ? 'हि' : 'म'}
            </button>
          ))}
        </div>

        <div className="absolute bottom-4 left-4 right-4 mx-auto max-w-4xl flex items-end gap-3.5 text-white">
          {restaurant.logoUrl && (
            <img
              src={restaurant.logoUrl}
              alt={restaurant.name}
              className="h-16 w-16 rounded-2xl border-2 border-white object-cover shadow-lg shrink-0 bg-white"
            />
          )}
          <div className="min-w-0 flex-1">
            <h1 className="text-xl sm:text-2xl font-extrabold truncate">{restaurant.name}</h1>
            <p className="text-xs text-slate-200 line-clamp-1">{restaurant.description}</p>
            <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-slate-200">
              {restaurant.address?.city && (
                <span className="inline-flex items-center gap-1">
                  <MapPin className="h-3 w-3 text-orange-400" /> {restaurant.address.city}
                </span>
              )}
              {reviews.totalReviews > 0 && (
                <span className="inline-flex items-center gap-1 rounded-full bg-white/20 px-2 py-0.5 font-semibold">
                  <Star className="h-3 w-3 text-amber-400 fill-amber-400" /> {reviews.averageRating} ({reviews.totalReviews})
                </span>
              )}
              {tableInfo && (
                <span className="rounded-full bg-emerald-500 px-2.5 py-0.5 font-bold text-white shadow">
                  {t.table}: {tableInfo.label}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {tableError && (
        <div className="mx-auto max-w-4xl px-4 mt-3">
          <div className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs font-medium text-amber-800">
            {tableError}
          </div>
        </div>
      )}

      {/* Primary Section Tabs */}
      <div className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur">
        <div className="mx-auto flex max-w-4xl overflow-x-auto no-scrollbar px-3">
          {[
            { id: 'menu', label: t.menu, icon: UtensilsCrossed },
            { id: 'quiz', label: t.quiz, icon: Gamepad2 },
            { id: 'nearby', label: t.nearby, icon: MapPin },
            { id: 'reviews', label: t.reviews, icon: Star },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                type="button"
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-1.5 whitespace-nowrap border-b-2 px-4 py-3 text-xs sm:text-sm font-bold transition ${
                  active ? 'border-orange-600 text-orange-600' : 'border-transparent text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4" />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="mx-auto max-w-4xl px-4 pt-5 space-y-5">
        {activeTab === 'menu' && (
          <>
            {/* Search & Veg Filter */}
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3.5 top-3 h-4 w-4 text-slate-400" />
                <input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={t.searchPlaceholder}
                  className="w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 py-2.5 text-sm shadow-sm focus:border-orange-500 focus:outline-none"
                />
              </div>
              <button
                type="button"
                onClick={() => setVegOnly((v) => !v)}
                className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2.5 text-xs font-bold transition ${
                  vegOnly
                    ? 'border-emerald-600 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-700'
                }`}
              >
                <DietaryBadge type="veg" /> {t.vegOnly}
              </button>
            </div>

            {/* Category Pills */}
            <div className="flex gap-2 overflow-x-auto no-scrollbar pb-1">
              <button
                type="button"
                onClick={() => setSelectedCat('all')}
                className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold transition ${
                  selectedCat === 'all' ? 'bg-slate-900 text-white' : 'bg-white border border-slate-200 text-slate-700'
                }`}
              >
                {t.allCategories}
              </button>
              {categories.map((cat) => (
                <button
                  type="button"
                  key={cat._id}
                  onClick={() => setSelectedCat(cat._id)}
                  className={`whitespace-nowrap rounded-full px-4 py-1.5 text-xs font-bold transition ${
                    selectedCat === cat._id
                      ? 'bg-slate-900 text-white'
                      : 'bg-white border border-slate-200 text-slate-700'
                  }`}
                >
                  {getTranslated(cat, 'name', lang)}
                </button>
              ))}
            </div>

            {/* Dishes Grid */}
            {filteredDishes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-14 text-center text-sm text-slate-500">
                {t.noDishes}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {filteredDishes.map((dish) => (
                  <div
                    key={dish._id}
                    onClick={() => setActiveDish(dish)}
                    className={`cursor-pointer rounded-2xl border border-slate-200 bg-white p-3.5 shadow-sm transition hover:border-orange-300 flex gap-3.5 ${
                      !dish.isAvailable ? 'opacity-60' : ''
                    }`}
                  >
                    <div className="flex-1 min-w-0 flex flex-col justify-between">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 mb-1">
                          <DietaryBadge type={dish.dietaryType} />
                          <SpicyBadge level={dish.spicyLevel} />
                          {dish.isBestSeller && (
                            <span className="rounded bg-amber-100 px-1.5 py-0.5 text-[10px] font-bold text-amber-800">
                              {t.bestSeller}
                            </span>
                          )}
                        </div>
                        <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                          {getTranslated(dish, 'name', lang)}
                        </h3>
                        <p className="mt-0.5 text-xs text-slate-500 line-clamp-2">
                          {getTranslated(dish, 'description', lang)}
                        </p>
                      </div>

                      <div className="mt-3 flex items-center justify-between">
                        <span className="text-sm sm:text-base font-extrabold text-slate-900">
                          {currency}
                          {dish.price}
                        </span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-slate-500">
                          <Clock className="h-3 w-3" /> {dish.preparationTime}m
                        </span>
                      </div>
                    </div>

                    <div className="relative h-28 w-28 shrink-0">
                      {dish.imageUrl ? (
                        <img src={dish.imageUrl} alt={dish.name} className="h-full w-full rounded-xl object-cover" />
                      ) : (
                        <div className="flex h-full w-full items-center justify-center rounded-xl bg-orange-50 text-xs font-bold text-orange-400">
                          DineQR
                        </div>
                      )}
                      <button
                        type="button"
                        disabled={!dish.isAvailable}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (dish.variants?.length || dish.addOns?.length || dish.sauces?.length) {
                            setActiveDish(dish);
                          } else {
                            addItem({ dish, quantity: 1 });
                          }
                        }}
                        className="absolute -bottom-2 left-1/2 -translate-x-1/2 rounded-lg border border-orange-600 bg-white px-4 py-1 text-xs font-extrabold text-orange-600 shadow hover:bg-orange-600 hover:text-white disabled:border-slate-300 disabled:text-slate-400"
                      >
                        {dish.isAvailable ? `+ ${t.addToCart}` : t.unavailable}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </>
        )}

        {activeTab === 'quiz' && (
          <CustomerQuizSection
            slug={slug}
            quizzes={quizzes}
            tableInfo={tableInfo}
            onUnlockCoupon={(code) => setUnlockedCoupon(code)}
          />
        )}

        {activeTab === 'nearby' && (
          <div className="space-y-4">
            <div className="rounded-2xl bg-white border border-slate-200 p-4">
              <h3 className="font-bold text-slate-900">Nearby Tourist Attractions</h3>
              <p className="text-xs text-slate-500">Verified places curated by {restaurant.name}.</p>
            </div>
            {touristPlaces.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-12 text-center text-sm text-slate-500">
                No tourist attractions added by this restaurant yet.
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2">
                {touristPlaces.map((place) => (
                  <div key={place._id} className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                    {place.photos?.[0] && (
                      <img src={place.photos[0]} alt={place.name} className="h-44 w-full object-cover" />
                    )}
                    <div className="p-4 space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="rounded-full bg-orange-50 px-2.5 py-0.5 text-[11px] font-bold text-orange-700">
                          {place.category}
                        </span>
                        {place.distance && <span className="text-xs font-semibold text-slate-500">{place.distance} away</span>}
                      </div>
                      <h4 className="text-base font-bold text-slate-900">{place.name}</h4>
                      <p className="text-xs text-slate-600 leading-relaxed">{place.description}</p>
                      <div className="grid grid-cols-2 gap-2 pt-2 text-[11px] text-slate-600 border-t border-slate-100">
                        <div>
                          <span className="font-semibold text-slate-800">Hours:</span> {place.openingHours || 'Open daily'}
                        </div>
                        <div>
                          <span className="font-semibold text-slate-800">Entry:</span> {place.entryFee || 'Free'}
                        </div>
                      </div>
                      {place.address && <p className="text-[11px] text-slate-500">{place.address}</p>}
                      {place.googleMapsUrl && (
                        <a
                          href={place.googleMapsUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="mt-2 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 py-2 text-xs font-bold text-white hover:bg-slate-800"
                        >
                          Google Maps Directions <ExternalLink className="h-3.5 w-3.5" />
                        </a>
                      )}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'reviews' && (
          <div className="space-y-6">
            {coupons.length > 0 && (
              <div className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
                <h3 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                  <Tag className="h-4 w-4 text-orange-600" /> Available Offers & Coupons
                </h3>
                <div className="grid gap-3 sm:grid-cols-2">
                  {coupons.map((c) => (
                    <div key={c._id} className="rounded-xl border border-dashed border-orange-300 bg-orange-50/70 p-3">
                      <span className="font-mono text-xs font-extrabold text-orange-800">{c.code}</span>
                      <p className="text-sm font-bold text-slate-900 mt-0.5">{c.title}</p>
                      <p className="text-xs text-slate-600">{c.description}</p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Leave a Review */}
            <form onSubmit={handleReviewSubmit} className="rounded-2xl border border-slate-200 bg-white p-5 space-y-3">
              <h3 className="text-sm font-bold text-slate-900">Share Your Feedback</h3>
              <div className="grid gap-3 sm:grid-cols-2">
                <input
                  required
                  placeholder="Your Name"
                  value={reviewForm.customerName}
                  onChange={(e) => setReviewForm({ ...reviewForm, customerName: e.target.value })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <select
                  value={reviewForm.rating}
                  onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}
                  className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
                >
                  {[5, 4, 3, 2, 1].map((n) => (
                    <option key={n} value={n}>
                      {n} Stars
                    </option>
                  ))}
                </select>
              </div>
              <textarea
                rows={2}
                placeholder="How was the food and service?"
                value={reviewForm.comment}
                onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              {reviewMsg && <p className="text-xs font-semibold text-emerald-700">{reviewMsg}</p>}
              <button type="submit" className="rounded-xl bg-orange-600 px-5 py-2 text-xs font-bold text-white">
                Submit Review
              </button>
            </form>

            {/* Reviews List */}
            <div className="space-y-3">
              {reviews.items.map((r) => (
                <div key={r._id} className="rounded-2xl border border-slate-200 bg-white p-4 space-y-1.5">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900">{r.customerName}</span>
                    <span className="text-xs font-bold text-amber-600">{r.rating} ★</span>
                  </div>
                  <p className="text-xs text-slate-600">{r.comment}</p>
                  {r.adminReply && (
                    <p className="mt-2 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-700">
                      <strong>{restaurant.name}:</strong> {r.adminReply}
                    </p>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Floating Bottom Cart Bar */}
      {(itemCount > 0 || unlockedCoupon) && (
        <div className="fixed bottom-4 left-4 right-4 z-30 mx-auto max-w-2xl">
          <button
            type="button"
            onClick={() => setCartOpen(true)}
            className="flex w-full items-center justify-between rounded-2xl bg-slate-900 px-5 py-3.5 text-white shadow-xl"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-600">
                <ShoppingBag className="h-4 w-4" />
              </div>
              <div className="text-left">
                <p className="text-xs text-slate-300">
                  {itemCount} item(s) {tableInfo ? `· ${tableInfo.label}` : ''}
                </p>
                <p className="text-sm font-extrabold">
                  {currency}
                  {subtotal.toFixed(2)}
                </p>
              </div>
            </div>
            <span className="rounded-xl bg-orange-600 px-4 py-2 text-xs font-bold">{t.viewCart} →</span>
          </button>
        </div>
      )}

      {activeDish && (
        <DishDetailModal
          dish={activeDish}
          currencySymbol={currency}
          lang={lang}
          t={t}
          onClose={() => setActiveDish(null)}
          onAdd={addItem}
        />
      )}

      {cartOpen && (
        <CartDrawer
          restaurant={restaurant}
          settings={settings}
          lang={lang}
          t={t}
          initialCoupon={unlockedCoupon}
          onClose={() => setCartOpen(false)}
        />
      )}
    </div>
  );
}
