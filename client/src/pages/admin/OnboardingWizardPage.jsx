import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Check, Upload, ArrowRight, ArrowLeft, ExternalLink, Sparkles } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';

const STEPS = [
  '1. Restaurant Info',
  '2. Logo & Cover',
  '3. Address & Maps',
  '4. WhatsApp & Tax',
  '5. Categories',
  '6. Tables',
  '7. Generate QR',
  '8. Publish Live',
];

export function OnboardingWizardPage() {
  const { refreshMe } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    slug: '',
    description: '',
    logoUrl: '',
    coverImageUrl: '',
    address: { street: '', city: '', state: '', postalCode: '', country: 'India', googleMapsUrl: '' },
    contactNumber: '',
    whatsappNumber: '',
    isPublished: false,
    settings: { currency: 'INR', currencySymbol: '₹', gstEnabled: true, gstPercentage: 5, defaultLanguage: 'en' },
  });

  const [categories, setCategories] = useState([]);
  const [newCategory, setNewCategory] = useState('');
  const [tables, setTables] = useState([]);
  const [bulkCount, setBulkCount] = useState(4);

  const loadData = async () => {
    try {
      const [restRes, catRes, tblRes] = await Promise.all([
        api.get('/restaurant/me'),
        api.get('/menu/categories'),
        api.get(`/tables?origin=${encodeURIComponent(window.location.origin)}`),
      ]);
      const { restaurant, settings } = restRes.data.data;
      setForm({
        name: restaurant.name || '',
        slug: restaurant.slug || '',
        description: restaurant.description || '',
        logoUrl: restaurant.logoUrl || '',
        coverImageUrl: restaurant.coverImageUrl || '',
        address: restaurant.address || { street: '', city: '', state: '', postalCode: '', country: 'India', googleMapsUrl: '' },
        contactNumber: restaurant.contactNumber || '',
        whatsappNumber: restaurant.whatsappNumber || '',
        isPublished: Boolean(restaurant.isPublished),
        settings: {
          currency: settings?.currency || 'INR',
          currencySymbol: settings?.currencySymbol || '₹',
          gstEnabled: settings?.gstEnabled ?? true,
          gstPercentage: settings?.gstPercentage ?? 5,
          defaultLanguage: settings?.defaultLanguage || 'en',
        },
      });
      setStep(restaurant.onboardingStep || 1);
      setCategories(catRes.data.data || []);
      setTables(tblRes.data.data || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const handleUpload = async (file, targetField) => {
    if (!file) return;
    setSaving(true);
    setError('');
    try {
      const fd = new FormData();
      fd.append('image', file);
      fd.append('folder', 'branding');
      const res = await api.post('/restaurant/upload', fd);
      setForm((prev) => ({ ...prev, [targetField]: res.data.data.url }));
      setMessage('Image uploaded successfully');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const saveStep = async (nextStepValue, publishOverride) => {
    setSaving(true);
    setError('');
    setMessage('');
    try {
      const payload = {
        ...form,
        isPublished: typeof publishOverride === 'boolean' ? publishOverride : form.isPublished,
        onboardingStep: nextStepValue || step,
      };
      await api.put('/restaurant/me', payload);
      await refreshMe();
      if (typeof publishOverride === 'boolean') {
        setForm((p) => ({ ...p, isPublished: publishOverride }));
      }
      if (nextStepValue) setStep(nextStepValue);
      setMessage('Progress saved');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    try {
      const res = await api.post('/menu/categories', { name: newCategory.trim() });
      setCategories((prev) => [...prev, res.data.data]);
      setNewCategory('');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateTables = async () => {
    setSaving(true);
    try {
      await api.post('/tables/bulk', {
        count: Number(bulkCount) || 4,
        startFrom: tables.length + 1,
        origin: window.location.origin,
      });
      const tblRes = await api.get(`/tables?origin=${encodeURIComponent(window.location.origin)}`);
      setTables(tblRes.data.data || []);
      setMessage('Tables and QR codes generated');
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="p-8 text-center text-sm text-slate-500">Loading onboarding wizard...</div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900 flex items-center gap-2">
            <Sparkles className="h-6 w-6 text-orange-600" /> Restaurant Setup Wizard
          </h2>
          <p className="text-sm text-slate-500">Complete these 8 steps to launch your QR ordering menu live.</p>
        </div>
        {form.isPublished && (
          <a
            href={`/menu/${form.slug}`}
            target="_blank"
            rel="noreferrer"
            className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-bold text-white hover:bg-emerald-700"
          >
            View Live Menu <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
      </div>

      {/* Stepper */}
      <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-8 gap-2">
        {STEPS.map((label, idx) => {
          const sNum = idx + 1;
          const active = step === sNum;
          const completed = step > sNum || (sNum === 8 && form.isPublished);
          return (
            <button
              type="button"
              key={label}
              onClick={() => setStep(sNum)}
              className={`rounded-xl border px-2.5 py-2 text-left text-xs font-semibold transition ${
                active
                  ? 'border-orange-600 bg-orange-50 text-orange-800'
                  : completed
                  ? 'border-emerald-200 bg-emerald-50 text-emerald-800'
                  : 'border-slate-200 bg-white text-slate-600'
              }`}
            >
              <div className="flex items-center justify-between">
                <span className="truncate">{label}</span>
                {completed && <Check className="h-3.5 w-3.5 text-emerald-600 shrink-0" />}
              </div>
            </button>
          );
        })}
      </div>

      {message && <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-4 py-2.5 text-xs font-semibold text-emerald-700">{message}</div>}
      {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-2.5 text-xs font-semibold text-rose-700">{error}</div>}

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        {step === 1 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Step 1: Restaurant Identity</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Restaurant Name</label>
                <input
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Public Menu Slug</label>
                <input
                  value={form.slug}
                  onChange={(e) => setForm({ ...form, slug: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm font-mono"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Short Tagline / Description</label>
              <textarea
                rows={3}
                value={form.description}
                onChange={(e) => setForm({ ...form, description: e.target.value })}
                placeholder="Authentic regional cuisine with warm hospitality..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Step 2: Logo & Cover Image</h3>
            <div className="grid gap-6 sm:grid-cols-2">
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">Logo Image URL or Upload</label>
                <input
                  value={form.logoUrl}
                  onChange={(e) => setForm({ ...form, logoUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  <Upload className="h-4 w-4" /> Upload Logo
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e.target.files[0], 'logoUrl')} />
                </label>
                {form.logoUrl && <img src={form.logoUrl} alt="Logo" className="h-20 w-20 rounded-xl object-cover border" />}
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-slate-700">Cover Banner URL or Upload</label>
                <input
                  value={form.coverImageUrl}
                  onChange={(e) => setForm({ ...form, coverImageUrl: e.target.value })}
                  placeholder="https://..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
                <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-100">
                  <Upload className="h-4 w-4" /> Upload Cover
                  <input type="file" accept="image/*" className="hidden" onChange={(e) => handleUpload(e.target.files[0], 'coverImageUrl')} />
                </label>
                {form.coverImageUrl && <img src={form.coverImageUrl} alt="Cover" className="h-24 w-full rounded-xl object-cover border" />}
              </div>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Step 3: Address & Location</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <input
                placeholder="Street Address"
                value={form.address.street}
                onChange={(e) => setForm({ ...form, address: { ...form.address, street: e.target.value } })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
              />
              <input
                placeholder="City"
                value={form.address.city}
                onChange={(e) => setForm({ ...form, address: { ...form.address, city: e.target.value } })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                placeholder="State"
                value={form.address.state}
                onChange={(e) => setForm({ ...form, address: { ...form.address, state: e.target.value } })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                placeholder="Postal Code"
                value={form.address.postalCode}
                onChange={(e) => setForm({ ...form, address: { ...form.address, postalCode: e.target.value } })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <input
                placeholder="Google Maps Link"
                value={form.address.googleMapsUrl}
                onChange={(e) => setForm({ ...form, address: { ...form.address, googleMapsUrl: e.target.value } })}
                className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Step 4: WhatsApp Business & Tax Settings</h3>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">WhatsApp Order Number (with country code)</label>
                <input
                  value={form.whatsappNumber}
                  onChange={(e) => setForm({ ...form, whatsappNumber: e.target.value })}
                  placeholder="919822011223"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Contact Phone</label>
                <input
                  value={form.contactNumber}
                  onChange={(e) => setForm({ ...form, contactNumber: e.target.value })}
                  placeholder="+91 9822011223"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">Currency Symbol</label>
                <input
                  value={form.settings.currencySymbol}
                  onChange={(e) => setForm({ ...form, settings: { ...form.settings, currencySymbol: e.target.value } })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1">GST %</label>
                <input
                  type="number"
                  value={form.settings.gstPercentage}
                  onChange={(e) => setForm({ ...form, settings: { ...form.settings, gstPercentage: Number(e.target.value) } })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm"
                />
              </div>
            </div>
          </div>
        )}

        {step === 5 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Step 5: Add Menu Categories</h3>
            <form onSubmit={handleAddCategory} className="flex gap-2">
              <input
                value={newCategory}
                onChange={(e) => setNewCategory(e.target.value)}
                placeholder="e.g., Starters, Main Course, Desserts"
                className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <button type="submit" className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white">
                Add Category
              </button>
            </form>
            <div className="flex flex-wrap gap-2">
              {categories.map((c) => (
                <span key={c._id} className="rounded-full bg-orange-50 border border-orange-200 px-3 py-1 text-xs font-semibold text-orange-800">
                  {c.name}
                </span>
              ))}
            </div>
            <Link to="/admin/menu" className="inline-block text-xs font-semibold text-orange-600 hover:underline">
              Open full Menu & Dish Manager →
            </Link>
          </div>
        )}

        {step === 6 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Step 6: Add Dining Tables</h3>
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="number"
                min={1}
                max={30}
                value={bulkCount}
                onChange={(e) => setBulkCount(e.target.value)}
                className="w-24 rounded-xl border border-slate-200 px-3 py-2 text-sm"
              />
              <button
                type="button"
                disabled={saving}
                onClick={handleCreateTables}
                className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white"
              >
                Quick-Add {bulkCount} Tables
              </button>
            </div>
            <p className="text-xs text-slate-500">Current tables configured: {tables.length}</p>
          </div>
        )}

        {step === 7 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Step 7: Table QR Codes Preview</h3>
            {tables.length === 0 ? (
              <p className="text-sm text-slate-500">No tables created yet. Go back to Step 6 to add tables.</p>
            ) : (
              <div className="grid gap-4 sm:grid-cols-3 lg:grid-cols-4">
                {tables.slice(0, 8).map((tbl) => (
                  <div key={tbl._id} className="rounded-xl border border-slate-200 p-3 text-center">
                    <img src={tbl.qrDataUrl} alt={tbl.label} className="mx-auto h-28 w-28" />
                    <p className="mt-2 text-xs font-bold text-slate-900">{tbl.label}</p>
                  </div>
                ))}
              </div>
            )}
            <Link to="/admin/tables" className="inline-block text-xs font-semibold text-orange-600 hover:underline">
              Download PNG / Printable PDF QR Cards →
            </Link>
          </div>
        )}

        {step === 8 && (
          <div className="space-y-4">
            <h3 className="text-lg font-bold text-slate-900">Step 8: Publish Your Restaurant Menu</h3>
            <p className="text-sm text-slate-600">
              Your public QR ordering URL will be:{' '}
              <span className="font-mono font-semibold text-slate-900">
                {window.location.origin}/menu/{form.slug}
              </span>
            </p>
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                disabled={saving}
                onClick={() => saveStep(8, true)}
                className="rounded-xl bg-emerald-600 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-700"
              >
                {form.isPublished ? 'Published Live ✓' : 'Publish Restaurant Menu Now'}
              </button>
              {form.isPublished && (
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => saveStep(8, false)}
                  className="rounded-xl border border-slate-300 px-4 py-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  Unpublish (Draft)
                </button>
              )}
            </div>
          </div>
        )}

        <div className="flex items-center justify-between border-t border-slate-100 pt-4">
          <button
            type="button"
            disabled={step <= 1}
            onClick={() => setStep((s) => Math.max(1, s - 1))}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-4 py-2 text-sm font-semibold text-slate-700 disabled:opacity-40"
          >
            <ArrowLeft className="h-4 w-4" /> Previous
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => saveStep(step < 8 ? step + 1 : 8)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-5 py-2 text-sm font-bold text-white hover:bg-orange-700"
          >
            {step < 8 ? (
              <>
                Save & Next <ArrowRight className="h-4 w-4" />
              </>
            ) : (
              'Save Settings'
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
