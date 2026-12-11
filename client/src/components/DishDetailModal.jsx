import { useState } from 'react';
import { X, Clock, AlertTriangle, Check } from 'lucide-react';
import { DietaryBadge, SpicyBadge } from './DietaryBadge';
import { getTranslated } from '../utils/i18n';

export function DishDetailModal({ dish, currencySymbol = '₹', lang = 'en', onClose, onAdd, t }) {
  const [selectedVariant, setSelectedVariant] = useState(
    dish.variants && dish.variants.length > 0 ? dish.variants[0] : null
  );
  const [selectedAddOns, setSelectedAddOns] = useState([]);
  const [selectedSauces, setSelectedSauces] = useState([]);
  const [quantity, setQuantity] = useState(1);
  const [specialInstructions, setSpecialInstructions] = useState('');

  const toggleAddOn = (addon) => {
    setSelectedAddOns((prev) =>
      prev.some((a) => a.name === addon.name) ? prev.filter((a) => a.name !== addon.name) : [...prev, addon]
    );
  };

  const toggleSauce = (sauce) => {
    setSelectedSauces((prev) =>
      prev.some((s) => s.name === sauce.name) ? prev.filter((s) => s.name !== sauce.name) : [...prev, sauce]
    );
  };

  const basePrice = selectedVariant ? selectedVariant.price : dish.price;
  const extrasPrice =
    selectedAddOns.reduce((s, a) => s + a.price, 0) + selectedSauces.reduce((s, a) => s + a.price, 0);
  const totalUnitPrice = basePrice + extrasPrice;

  const handleConfirm = () => {
    onAdd({
      dish,
      quantity,
      variant: selectedVariant,
      addOns: selectedAddOns,
      sauces: selectedSauces,
      specialInstructions,
    });
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-900/60 backdrop-blur-sm p-0 sm:p-4">
      <div className="w-full max-w-lg max-h-[92vh] overflow-y-auto rounded-t-3xl sm:rounded-2xl bg-white shadow-2xl">
        <div className="relative">
          {dish.imageUrl ? (
            <img src={dish.imageUrl} alt={dish.name} className="h-56 w-full object-cover" />
          ) : (
            <div className="flex h-40 w-full items-center justify-center bg-orange-50 text-orange-400 font-semibold">
              {getTranslated(dish, 'name', lang)}
            </div>
          )}
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 rounded-full bg-white/90 p-2 text-slate-700 shadow hover:bg-white"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="p-5 space-y-5">
          <div>
            <div className="flex flex-wrap items-center gap-2 mb-1.5">
              <DietaryBadge type={dish.dietaryType} showLabel />
              <SpicyBadge level={dish.spicyLevel} />
              <span className="inline-flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
                <Clock className="h-3 w-3" /> {dish.preparationTime} {t.mins}
              </span>
            </div>
            <h3 className="text-xl font-bold text-slate-900">{getTranslated(dish, 'name', lang)}</h3>
            <p className="mt-1 text-sm text-slate-600">{getTranslated(dish, 'description', lang)}</p>
          </div>

          {dish.ingredients?.length > 0 && (
            <div className="rounded-xl bg-slate-50 p-3">
              <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">{t.ingredients}</p>
              <p className="mt-1 text-sm text-slate-700">{dish.ingredients.join(', ')}</p>
            </div>
          )}

          {dish.allergens?.length > 0 && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-800">
              <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
              <div>
                <span className="font-semibold">{t.allergens}: </span>
                {dish.allergens.join(', ')}
              </div>
            </div>
          )}

          {dish.variants?.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-slate-900 mb-2">Choose Size / Variant</h4>
              <div className="grid grid-cols-2 gap-2">
                {dish.variants.map((v) => {
                  const active = selectedVariant?.name === v.name;
                  return (
                    <button
                      type="button"
                      key={v.name}
                      onClick={() => setSelectedVariant(v)}
                      className={`flex items-center justify-between rounded-xl border p-3 text-left text-sm transition ${
                        active ? 'border-orange-500 bg-orange-50 font-semibold text-orange-900' : 'border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      <span>{v.name}</span>
                      <span>
                        {currencySymbol}
                        {v.price}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {dish.sauces?.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-slate-900 mb-2">Sauces & Dips</h4>
              <div className="space-y-2">
                {dish.sauces.map((s) => {
                  const checked = selectedSauces.some((item) => item.name === s.name);
                  return (
                    <button
                      type="button"
                      key={s.name}
                      onClick={() => toggleSauce(s)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-sm ${
                        checked ? 'border-orange-500 bg-orange-50' : 'border-slate-200'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded border ${
                            checked ? 'border-orange-600 bg-orange-600 text-white' : 'border-slate-300'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                        {s.name}
                      </span>
                      <span className="text-slate-600">
                        {s.price > 0 ? `+${currencySymbol}${s.price}` : 'Free'}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {dish.addOns?.length > 0 && (
            <div>
              <h4 className="text-sm font-semibold text-slate-900 mb-2">Extra Toppings / Add-ons</h4>
              <div className="space-y-2">
                {dish.addOns.map((a) => {
                  const checked = selectedAddOns.some((item) => item.name === a.name);
                  return (
                    <button
                      type="button"
                      key={a.name}
                      onClick={() => toggleAddOn(a)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3 py-2.5 text-sm ${
                        checked ? 'border-orange-500 bg-orange-50' : 'border-slate-200'
                      }`}
                    >
                      <span className="flex items-center gap-2">
                        <span
                          className={`flex h-4 w-4 items-center justify-center rounded border ${
                            checked ? 'border-orange-600 bg-orange-600 text-white' : 'border-slate-300'
                          }`}
                        >
                          {checked && <Check className="h-3 w-3" />}
                        </span>
                        {a.name}
                      </span>
                      <span className="text-slate-600">
                        +{currencySymbol}
                        {a.price}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-600 mb-1.5">{t.specialInstructions}</label>
            <input
              type="text"
              value={specialInstructions}
              onChange={(e) => setSpecialInstructions(e.target.value)}
              placeholder="e.g., Less spicy, no onion..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
            />
          </div>

          <div className="flex items-center justify-between gap-3 pt-2 border-t border-slate-100">
            <div className="flex items-center rounded-xl border border-slate-200 bg-slate-50">
              <button
                type="button"
                onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                className="px-3.5 py-2 text-lg font-semibold text-slate-700"
              >
                -
              </button>
              <span className="px-3 text-sm font-bold">{quantity}</span>
              <button
                type="button"
                onClick={() => setQuantity((q) => q + 1)}
                className="px-3.5 py-2 text-lg font-semibold text-slate-700"
              >
                +
              </button>
            </div>

            <button
              type="button"
              disabled={!dish.isAvailable}
              onClick={handleConfirm}
              className="flex-1 rounded-xl bg-orange-600 px-5 py-3 text-sm font-bold text-white shadow-sm hover:bg-orange-700 disabled:bg-slate-300"
            >
              {dish.isAvailable
                ? `${t.addToCart} · ${currencySymbol}${(totalUnitPrice * quantity).toFixed(0)}`
                : t.unavailable}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
