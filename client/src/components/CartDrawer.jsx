import { useState } from 'react';
import { X, Trash2, Tag, MessageCircle, ExternalLink, CheckCircle2, Info } from 'lucide-react';
import api from '../services/api';
import { useCart } from '../context/CartContext';
import { getTranslated } from '../utils/i18n';
import { StatusBadge } from './StatusBadge';

export function CartDrawer({ restaurant, settings, lang, t, onClose, initialCoupon = '' }) {
  const { items, tableInfo, subtotal, updateQuantity, removeItem, clearCart } = useCart();
  const [couponInput, setCouponInput] = useState(initialCoupon);
  const [appliedCoupon, setAppliedCoupon] = useState(null);
  const [couponError, setCouponError] = useState('');
  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [specialInstructions, setSpecialInstructions] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState('');
  const [placedResult, setPlacedResult] = useState(null);
  const [trackingOrder, setTrackingOrder] = useState(null);

  const currency = settings?.currencySymbol || '₹';
  const gstPct = settings?.gstEnabled ? Number(settings?.gstPercentage || 0) : 0;
  const discount = appliedCoupon ? appliedCoupon.discountAmount : 0;
  const taxable = Math.max(0, subtotal - discount);
  const gstAmount = Math.round(((taxable * gstPct) / 100) * 100) / 100;
  const grandTotal = Math.round((taxable + gstAmount) * 100) / 100;

  const handleApplyCoupon = async () => {
    if (!couponInput.trim()) return;
    setCouponError('');
    try {
      const res = await api.post(`/public/menu/${restaurant.slug}/validate-coupon`, {
        code: couponInput.trim(),
        subtotal,
      });
      setAppliedCoupon(res.data.data);
    } catch (err) {
      setAppliedCoupon(null);
      setCouponError(err.message);
    }
  };

  const handlePlaceOrder = async () => {
    setSubmitting(true);
    setSubmitError('');
    try {
      const payload = {
        tableToken: tableInfo?.qrToken || '',
        customerName,
        customerPhone,
        couponCode: appliedCoupon?.code || '',
        specialInstructions,
        orderChannel: 'whatsapp',
        items: items.map((item) => ({
          dishId: item.dish._id,
          quantity: item.quantity,
          variantName: item.variant?.name || '',
          addOnNames: (item.addOns || []).map((a) => a.name),
          sauceNames: (item.sauces || []).map((s) => s.name),
          specialInstructions: item.specialInstructions || '',
        })),
      };

      const res = await api.post(`/public/menu/${restaurant.slug}/orders`, payload);
      const data = res.data.data;
      setPlacedResult(data);
      setTrackingOrder(data.order);
      clearCart();

      if (data.whatsappUrl) {
        window.open(data.whatsappUrl, '_blank', 'noopener,noreferrer');
      }
    } catch (err) {
      setSubmitError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  const refreshOrderStatus = async () => {
    if (!trackingOrder) return;
    try {
      const res = await api.get(`/public/menu/${restaurant.slug}/orders/${trackingOrder.orderNumber}`);
      setTrackingOrder(res.data.data);
    } catch {
      // ignore transient errors
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/60 backdrop-blur-sm">
      <div className="flex h-full w-full max-w-md flex-col bg-white shadow-2xl">
        <div className="flex items-center justify-between border-b border-slate-100 px-5 py-4">
          <div>
            <h3 className="text-lg font-bold text-slate-900">{t.yourOrder}</h3>
            <p className="text-xs text-slate-500">
              {tableInfo ? `${t.table}: ${tableInfo.label}` : 'Walk-in / Self Pickup'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-full p-2 text-slate-500 hover:bg-slate-100"
            aria-label="Close Cart"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-5 space-y-4">
          {placedResult ? (
            <div className="space-y-4">
              <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-4 space-y-2">
                <div className="flex items-center gap-2 text-emerald-800 font-bold">
                  <CheckCircle2 className="h-5 w-5" />
                  Order Saved: {placedResult.order.orderNumber}
                </div>
                <p className="text-xs text-emerald-700 leading-relaxed">{placedResult.clickToChatNotice}</p>
                {placedResult.whatsappUrl && (
                  <a
                    href={placedResult.whatsappUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="mt-2 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-bold text-white hover:bg-emerald-700"
                  >
                    <MessageCircle className="h-4 w-4" />
                    Open WhatsApp & Press Send
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>

              {trackingOrder && (
                <div className="rounded-2xl border border-slate-200 p-4 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-sm font-bold text-slate-900">Live Order Status</span>
                    <button
                      type="button"
                      onClick={refreshOrderStatus}
                      className="text-xs font-semibold text-orange-600 hover:underline"
                    >
                      Refresh Status
                    </button>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs text-slate-500">{trackingOrder.tableLabel}</span>
                    <StatusBadge status={trackingOrder.status} />
                  </div>
                  <div className="text-xs text-slate-600 space-y-1 border-t border-slate-100 pt-2">
                    {trackingOrder.items.map((it, idx) => (
                      <div key={idx} className="flex justify-between">
                        <span>
                          {it.name} x {it.quantity}
                        </span>
                        <span>
                          {currency}
                          {it.itemTotal.toFixed(2)}
                        </span>
                      </div>
                    ))}
                    <div className="flex justify-between font-bold text-slate-900 pt-1 border-t border-slate-100">
                      <span>Total</span>
                      <span>
                        {currency}
                        {trackingOrder.totalAmount.toFixed(2)}
                      </span>
                    </div>
                  </div>
                </div>
              )}

              <div className="rounded-xl bg-slate-50 p-3">
                <p className="text-xs font-semibold text-slate-500 mb-1">Formatted WhatsApp Summary</p>
                <pre className="whitespace-pre-wrap text-xs text-slate-700 font-sans">
                  {placedResult.whatsappSummary}
                </pre>
              </div>
            </div>
          ) : items.length === 0 ? (
            <div className="py-16 text-center text-sm text-slate-500">
              Your cart is empty. Add delicious dishes from the menu!
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {items.map((item) => {
                  const base = item.variant ? item.variant.price : item.dish.price;
                  const extras =
                    (item.addOns || []).reduce((s, a) => s + a.price, 0) +
                    (item.sauces || []).reduce((s, a) => s + a.price, 0);
                  const lineTotal = (base + extras) * item.quantity;

                  return (
                    <div key={item.signature} className="rounded-xl border border-slate-200 p-3 space-y-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-slate-900 text-sm">
                            {getTranslated(item.dish, 'name', lang)}
                            {item.variant ? ` (${item.variant.name})` : ''}
                          </p>
                          {item.addOns?.length > 0 && (
                            <p className="text-xs text-slate-500">
                              + Add-ons: {item.addOns.map((a) => a.name).join(', ')}
                            </p>
                          )}
                          {item.sauces?.length > 0 && (
                            <p className="text-xs text-slate-500">
                              + Sauces: {item.sauces.map((s) => s.name).join(', ')}
                            </p>
                          )}
                          {item.specialInstructions && (
                            <p className="text-xs italic text-orange-700">Note: {item.specialInstructions}</p>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => removeItem(item.signature)}
                          className="text-slate-400 hover:text-rose-600"
                          aria-label="Remove item"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      </div>

                      <div className="flex items-center justify-between">
                        <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50">
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.signature, -1)}
                            className="px-2.5 py-1 text-sm font-bold text-slate-700"
                          >
                            -
                          </button>
                          <span className="px-2.5 text-xs font-bold">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => updateQuantity(item.signature, 1)}
                            className="px-2.5 py-1 text-sm font-bold text-slate-700"
                          >
                            +
                          </button>
                        </div>
                        <span className="text-sm font-bold text-slate-900">
                          {currency}
                          {lineTotal.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Coupon box */}
              <div className="rounded-xl border border-slate-200 p-3 space-y-2">
                <div className="flex gap-2">
                  <div className="relative flex-1">
                    <Tag className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
                    <input
                      type="text"
                      value={couponInput}
                      onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                      placeholder="Coupon code (e.g. KILLA10)"
                      className="w-full rounded-lg border border-slate-200 pl-9 pr-3 py-2 text-xs font-semibold uppercase focus:border-orange-500 focus:outline-none"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={handleApplyCoupon}
                    className="rounded-lg bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800"
                  >
                    {t.applyCoupon}
                  </button>
                </div>
                {appliedCoupon && (
                  <p className="text-xs font-medium text-emerald-700">
                    Applied {appliedCoupon.code}: -{currency}
                    {appliedCoupon.discountAmount.toFixed(2)}
                  </p>
                )}
                {couponError && <p className="text-xs text-rose-600">{couponError}</p>}
              </div>

              {/* Customer details */}
              <div className="space-y-2.5">
                <input
                  type="text"
                  value={customerName}
                  onChange={(e) => setCustomerName(e.target.value)}
                  placeholder={t.customerName}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
                />
                <input
                  type="tel"
                  value={customerPhone}
                  onChange={(e) => setCustomerPhone(e.target.value)}
                  placeholder={t.customerPhone}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm focus:border-orange-500 focus:outline-none"
                />
                <textarea
                  rows={2}
                  value={specialInstructions}
                  onChange={(e) => setSpecialInstructions(e.target.value)}
                  placeholder={t.specialInstructions}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
                />
              </div>

              {/* Totals */}
              <div className="rounded-xl bg-slate-50 p-3.5 space-y-1.5 text-sm">
                <div className="flex justify-between text-slate-600">
                  <span>{t.subtotal}</span>
                  <span>
                    {currency}
                    {subtotal.toFixed(2)}
                  </span>
                </div>
                {discount > 0 && (
                  <div className="flex justify-between text-emerald-700">
                    <span>{t.discount}</span>
                    <span>
                      -{currency}
                      {discount.toFixed(2)}
                    </span>
                  </div>
                )}
                {gstAmount > 0 && (
                  <div className="flex justify-between text-slate-600">
                    <span>
                      {t.gst} ({gstPct}%)
                    </span>
                    <span>
                      {currency}
                      {gstAmount.toFixed(2)}
                    </span>
                  </div>
                )}
                <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                  <span>{t.total}</span>
                  <span>
                    {currency}
                    {grandTotal.toFixed(2)}
                  </span>
                </div>
              </div>

              {submitError && (
                <div className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">{submitError}</div>
              )}

              <div className="flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                <Info className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{t.whatsappNote}</span>
              </div>
            </>
          )}
        </div>

        {!placedResult && items.length > 0 && (
          <div className="border-t border-slate-100 p-4">
            <button
              type="button"
              disabled={submitting}
              onClick={handlePlaceOrder}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-5 py-3.5 text-sm font-bold text-white shadow-lg shadow-emerald-600/20 hover:bg-emerald-700 disabled:opacity-60"
            >
              <MessageCircle className="h-5 w-5" />
              {submitting ? 'Saving Order...' : `${t.placeWhatsappOrder} · ${currency}${grandTotal.toFixed(2)}`}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
