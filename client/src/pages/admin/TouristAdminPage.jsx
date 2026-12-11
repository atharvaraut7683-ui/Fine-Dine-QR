import { useState, useEffect } from 'react';
import { MapPin, Star, Users, Plus, Trash2, Upload } from 'lucide-react';
import api from '../../services/api';

export function TouristAdminPage() {
  const [places, setPlaces] = useState([]);
  const [reviews, setReviews] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [replyDrafts, setReplyDrafts] = useState({});
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    category: 'Heritage',
    description: '',
    photoUrl: '',
    distance: '',
    openingHours: '',
    entryFee: 'Free',
    address: '',
    googleMapsUrl: '',
    contactInfo: '',
  });

  const loadAll = async () => {
    try {
      const [pRes, rRes, cRes] = await Promise.all([
        api.get('/engagement/tourist-places'),
        api.get('/engagement/reviews'),
        api.get('/engagement/customers'),
      ]);
      setPlaces(pRes.data.data || []);
      setReviews(rRes.data.data || []);
      setCustomers(cRes.data.data || []);
    } catch (err) {
      setError(err.message);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const handlePhotoUpload = async (file) => {
    if (!file) return;
    const fd = new FormData();
    fd.append('image', file);
    fd.append('folder', 'tourist');
    const res = await api.post('/restaurant/upload', fd);
    setForm((p) => ({ ...p, photoUrl: res.data.data.url }));
  };

  const handleCreatePlace = async (e) => {
    e.preventDefault();
    setError('');
    try {
      await api.post('/engagement/tourist-places', {
        ...form,
        photos: form.photoUrl ? [form.photoUrl] : [],
      });
      setForm({
        name: '',
        category: 'Heritage',
        description: '',
        photoUrl: '',
        distance: '',
        openingHours: '',
        entryFee: 'Free',
        address: '',
        googleMapsUrl: '',
        contactInfo: '',
      });
      loadAll();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleReplyReview = async (reviewId) => {
    await api.patch(`/engagement/reviews/${reviewId}`, { adminReply: replyDrafts[reviewId] || '' });
    loadAll();
  };

  return (
    <div className="space-y-8">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Nearby Tourist Info, Reviews & Loyalty</h2>
        <p className="text-sm text-slate-500">
          Only verified tourist attractions you enter here will appear on your customer QR menu.
        </p>
      </div>

      {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-700">{error}</div>}

      {/* Tourist Places */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-5">
        <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
          <MapPin className="h-4 w-4 text-orange-600" /> Add Verified Tourist Attraction
        </h3>

        <form onSubmit={handleCreatePlace} className="grid gap-3 sm:grid-cols-3">
          <input
            required
            placeholder="Place Name"
            value={form.name}
            onChange={(e) => setForm({ ...form, name: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            placeholder="Category (Fort, Temple, Viewpoint)"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            placeholder="Distance (e.g., 3.5 km)"
            value={form.distance}
            onChange={(e) => setForm({ ...form, distance: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            placeholder="Opening Hours (e.g., 6 AM - 6 PM)"
            value={form.openingHours}
            onChange={(e) => setForm({ ...form, openingHours: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            placeholder="Entry Fee"
            value={form.entryFee}
            onChange={(e) => setForm({ ...form, entryFee: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            placeholder="Google Maps Directions URL"
            value={form.googleMapsUrl}
            onChange={(e) => setForm({ ...form, googleMapsUrl: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          />
          <input
            placeholder="Address"
            value={form.address}
            onChange={(e) => setForm({ ...form, address: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
          />
          <div className="flex gap-2">
            <input
              placeholder="Photo URL"
              value={form.photoUrl}
              onChange={(e) => setForm({ ...form, photoUrl: e.target.value })}
              className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm"
            />
            <label className="inline-flex cursor-pointer items-center rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs font-semibold">
              <Upload className="h-4 w-4" />
              <input type="file" accept="image/*" className="hidden" onChange={(e) => handlePhotoUpload(e.target.files[0])} />
            </label>
          </div>
          <textarea
            rows={2}
            placeholder="Verified description..."
            value={form.description}
            onChange={(e) => setForm({ ...form, description: e.target.value })}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm sm:col-span-2"
          />
          <button type="submit" className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-sm font-bold text-white">
            <Plus className="h-4 w-4" /> Add Place
          </button>
        </form>

        <div className="grid gap-4 sm:grid-cols-2">
          {places.map((p) => (
            <div key={p._id} className="flex gap-3 rounded-xl border border-slate-200 p-3.5">
              {p.photos?.[0] && <img src={p.photos[0]} alt={p.name} className="h-20 w-24 rounded-lg object-cover shrink-0" />}
              <div className="flex-1 min-w-0">
                <div className="flex items-start justify-between">
                  <h4 className="font-bold text-slate-900 text-sm">{p.name}</h4>
                  <button
                    type="button"
                    onClick={async () => {
                      await api.delete(`/engagement/tourist-places/${p._id}`);
                      loadAll();
                    }}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
                <p className="text-xs text-orange-700 font-semibold">
                  {p.category} · {p.distance} · {p.entryFee}
                </p>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2">{p.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Reviews & Loyalty Customers */}
      <div className="grid gap-6 lg:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Star className="h-4 w-4 text-amber-500" /> Customer Reviews
          </h3>
          {reviews.length === 0 ? (
            <p className="text-sm text-slate-400">No reviews yet.</p>
          ) : (
            <div className="space-y-3">
              {reviews.map((r) => (
                <div key={r._id} className="rounded-xl border border-slate-200 p-3.5 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-sm text-slate-900">{r.customerName}</span>
                    <span className="text-xs font-bold text-amber-600">{r.rating} ★</span>
                  </div>
                  <p className="text-xs text-slate-600">{r.comment}</p>
                  {r.adminReply && <p className="text-xs text-emerald-700 bg-emerald-50 rounded-lg px-2.5 py-1.5">Reply: {r.adminReply}</p>}
                  <div className="flex gap-2 pt-1">
                    <input
                      placeholder="Write a reply..."
                      value={replyDrafts[r._id] ?? r.adminReply ?? ''}
                      onChange={(e) => setReplyDrafts({ ...replyDrafts, [r._id]: e.target.value })}
                      className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs"
                    />
                    <button
                      type="button"
                      onClick={() => handleReplyReview(r._id)}
                      className="rounded-lg bg-slate-900 px-3 py-1 text-xs font-semibold text-white"
                    >
                      Save Reply
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
          <h3 className="text-base font-bold text-slate-900 flex items-center gap-2">
            <Users className="h-4 w-4 text-orange-600" /> Loyalty Customers
          </h3>
          {customers.length === 0 ? (
            <p className="text-sm text-slate-400">Customers who enter their phone number appear here.</p>
          ) : (
            <div className="divide-y divide-slate-100">
              {customers.map((c) => (
                <div key={c._id} className="flex items-center justify-between py-2.5 text-sm">
                  <div>
                    <p className="font-semibold text-slate-900">{c.name}</p>
                    <p className="text-xs text-slate-500">{c.phone}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-bold text-orange-600">{c.loyaltyPoints} pts</p>
                    <p className="text-[11px] text-slate-500">{c.totalOrders} orders · ₹{c.totalSpent.toFixed(0)}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
