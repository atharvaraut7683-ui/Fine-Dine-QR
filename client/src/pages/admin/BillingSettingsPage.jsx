import { useState, useEffect } from 'react';
import { CheckCircle2, CreditCard, Palette } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

export function BillingSettingsPage() {
  const { refreshMe } = useAuth();
  const [plans, setPlans] = useState([]);
  const [subscription, setSubscription] = useState(null);
  const [billingCycle, setBillingCycle] = useState('monthly');
  const [settingsForm, setSettingsForm] = useState({
    currency: 'INR',
    currencySymbol: '₹',
    gstEnabled: true,
    gstPercentage: 5,
    gstNumber: '',
    defaultLanguage: 'en',
    primaryColor: '#ea580c',
    whatsappNumber: '',
    isPublished: false,
  });
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const loadAll = async () => {
    try {
      const [restRes, subRes] = await Promise.all([api.get('/restaurant/me'), api.get('/engagement/subscription')]);
      const { restaurant, settings } = restRes.data.data;
      setSettingsForm({
        currency: settings?.currency || 'INR',
        currencySymbol: settings?.currencySymbol || '₹',
        gstEnabled: settings?.gstEnabled ?? true,
        gstPercentage: settings?.gstPercentage ?? 5,
        gstNumber: settings?.gstNumber || '',
        defaultLanguage: settings?.defaultLanguage || 'en',
        primaryColor: settings?.themeColors?.primary || '#ea580c',
        whatsappNumber: restaurant.whatsappNumber || '',
        isPublished: Boolean(restaurant.isPublished),
      });
      setPlans(subRes.data.data.plans || []);
      setSubscription(subRes.data.data.subscription);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setMessage('');
    setError('');
    try {
      await api.put('/restaurant/me', {
        whatsappNumber: settingsForm.whatsappNumber,
        isPublished: settingsForm.isPublished,
        settings: {
          currency: settingsForm.currency,
          currencySymbol: settingsForm.currencySymbol,
          gstEnabled: settingsForm.gstEnabled,
          gstPercentage: Number(settingsForm.gstPercentage),
          gstNumber: settingsForm.gstNumber,
          defaultLanguage: settingsForm.defaultLanguage,
          themeColors: { primary: settingsForm.primaryColor },
        },
      });
      await refreshMe();
      setMessage('Restaurant settings updated');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpgrade = async (planName) => {
    setMessage('');
    setError('');
    try {
      const res = await api.post('/engagement/subscription/checkout', {
        plan: planName,
        billingCycle,
      });
      if (planName === 'FREE') {
        setMessage('Switched to FREE plan');
        loadAll();
        refreshMe();
        return;
      }
      const { checkout } = res.data.data;
      setMessage(
        `${res.data.message} — Razorpay Order ${checkout.orderId} (${checkout.currency} ${checkout.amount}). Configure RAZORPAY_KEY_ID & RAZORPAY_KEY_SECRET in server .env for live payments.`
      );
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Settings & SaaS Subscription</h2>
        <p className="text-sm text-slate-500">Configure currency, GST, theme color, language & Razorpay-ready billing.</p>
      </div>

      {message && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-xs font-semibold text-emerald-700">{message}</div>}
      {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-700">{error}</div>}

      <form onSubmit={handleSaveSettings} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <Palette className="h-4 w-4 text-orange-600" /> Storefront, GST & Language Settings
        </h3>

        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Currency Code</label>
            <input
              value={settingsForm.currency}
              onChange={(e) => setSettingsForm({ ...settingsForm, currency: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Currency Symbol</label>
            <input
              value={settingsForm.currencySymbol}
              onChange={(e) => setSettingsForm({ ...settingsForm, currencySymbol: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Default Menu Language</label>
            <select
              value={settingsForm.defaultLanguage}
              onChange={(e) => setSettingsForm({ ...settingsForm, defaultLanguage: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            >
              <option value="en">English</option>
              <option value="hi">Hindi (हिंदी)</option>
              <option value="mr">Marathi (मराठी)</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">GST %</label>
            <input
              type="number"
              value={settingsForm.gstPercentage}
              onChange={(e) => setSettingsForm({ ...settingsForm, gstPercentage: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp Order Number</label>
            <input
              value={settingsForm.whatsappNumber}
              onChange={(e) => setSettingsForm({ ...settingsForm, whatsappNumber: e.target.value })}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">Brand Theme Color</label>
            <input
              type="color"
              value={settingsForm.primaryColor}
              onChange={(e) => setSettingsForm({ ...settingsForm, primaryColor: e.target.value })}
              className="h-10 w-full rounded-xl border border-slate-200 p-1"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-6 pt-1 text-sm">
          <label className="flex items-center gap-2 font-medium text-slate-700">
            <input
              type="checkbox"
              checked={settingsForm.gstEnabled}
              onChange={(e) => setSettingsForm({ ...settingsForm, gstEnabled: e.target.checked })}
            />
            Enable GST calculation on orders
          </label>
          <label className="flex items-center gap-2 font-medium text-slate-700">
            <input
              type="checkbox"
              checked={settingsForm.isPublished}
              onChange={(e) => setSettingsForm({ ...settingsForm, isPublished: e.target.checked })}
            />
            Menu Published Live
          </label>
        </div>

        <button type="submit" className="rounded-xl bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-slate-800">
          Save Settings
        </button>
      </form>

      {/* Subscription Plans */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-lg font-bold text-slate-900 flex items-center gap-2">
            <CreditCard className="h-5 w-5 text-orange-600" /> Subscription Plans (Current: {subscription?.plan || 'FREE'})
          </h3>
          <div className="inline-flex rounded-xl border border-slate-200 bg-white p-1 text-xs font-semibold">
            <button
              type="button"
              onClick={() => setBillingCycle('monthly')}
              className={`rounded-lg px-3 py-1.5 ${billingCycle === 'monthly' ? 'bg-orange-600 text-white' : 'text-slate-600'}`}
            >
              Monthly
            </button>
            <button
              type="button"
              onClick={() => setBillingCycle('yearly')}
              className={`rounded-lg px-3 py-1.5 ${billingCycle === 'yearly' ? 'bg-orange-600 text-white' : 'text-slate-600'}`}
            >
              Yearly (Save 2 mo)
            </button>
          </div>
        </div>

        <div className="grid gap-5 md:grid-cols-3">
          {plans.map((p) => {
            const isCurrent = subscription?.plan === p.plan;
            const price = billingCycle === 'yearly' ? p.yearlyPrice : p.monthlyPrice;
            return (
              <div
                key={p.plan}
                className={`rounded-2xl border bg-white p-6 shadow-sm flex flex-col justify-between ${
                  isCurrent ? 'border-orange-500 ring-2 ring-orange-500/20' : 'border-slate-200'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-bold uppercase tracking-wider text-orange-600">{p.plan}</span>
                    {isCurrent && (
                      <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                        Active
                      </span>
                    )}
                  </div>
                  <h4 className="mt-1 text-lg font-bold text-slate-900">{p.name}</h4>
                  <div className="mt-2 text-3xl font-extrabold text-slate-900">
                    ₹{price}
                    <span className="text-xs font-medium text-slate-500">/{billingCycle === 'yearly' ? 'yr' : 'mo'}</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-500">{p.description}</p>
                  <ul className="mt-4 space-y-2 text-xs text-slate-700">
                    {p.highlights.map((h) => (
                      <li key={h} className="flex items-center gap-2">
                        <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <button
                  type="button"
                  disabled={isCurrent}
                  onClick={() => handleUpgrade(p.plan)}
                  className={`mt-6 w-full rounded-xl py-2.5 text-xs font-bold ${
                    isCurrent
                      ? 'bg-slate-100 text-slate-400 cursor-default'
                      : 'bg-orange-600 text-white hover:bg-orange-700'
                  }`}
                >
                  {isCurrent ? 'Current Plan' : `Select ${p.plan} (Razorpay Ready)`}
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
