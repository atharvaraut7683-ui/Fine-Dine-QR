import { useState, useEffect, useCallback } from 'react';
import { Building2, CheckCircle2, Ban, ShoppingBag, Users, Search } from 'lucide-react';
import api from '../../services/api';
import { StatusBadge } from '../../components/StatusBadge';

export function SuperAdminDashboard() {
  const [overview, setOverview] = useState(null);
  const [restaurants, setRestaurants] = useState([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [error, setError] = useState('');

  const loadData = useCallback(async () => {
    try {
      const params = new URLSearchParams();
      if (search) params.set('search', search);
      if (statusFilter) params.set('status', statusFilter);

      const [ovRes, restRes] = await Promise.all([
        api.get('/super-admin/overview'),
        api.get(`/super-admin/restaurants?${params.toString()}`),
      ]);
      setOverview(ovRes.data.data);
      setRestaurants(restRes.data.data.restaurants || []);
    } catch (err) {
      setError(err.message);
    }
  }, [search, statusFilter]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleStatusToggle = async (r) => {
    const nextStatus = r.status === 'active' ? 'suspended' : 'active';
    await api.patch(`/super-admin/restaurants/${r._id}/status`, { status: nextStatus });
    loadData();
  };

  const handlePlanChange = async (id, plan) => {
    await api.patch(`/super-admin/restaurants/${id}/subscription`, { plan });
    loadData();
  };

  const m = overview?.metrics;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Platform Overview</h2>
        <p className="text-sm text-slate-500">Manage all registered restaurants, subscriptions & platform metrics.</p>
      </div>

      {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-700">{error}</div>}

      {m && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: 'Total Restaurants', value: m.totalRestaurants, icon: Building2 },
            { label: 'Active Outlets', value: m.activeRestaurants, icon: CheckCircle2 },
            { label: 'Suspended', value: m.suspendedRestaurants, icon: Ban },
            { label: 'Total Orders', value: m.totalOrders, icon: ShoppingBag },
            { label: 'Total Customers', value: m.totalCustomers, icon: Users },
          ].map((card) => {
            const Icon = card.icon;
            return (
              <div key={card.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="flex items-center justify-between text-slate-500">
                  <span className="text-xs font-semibold uppercase">{card.label}</span>
                  <Icon className="h-4 w-4 text-orange-600" />
                </div>
                <div className="mt-2 text-2xl font-extrabold text-slate-900">{card.value}</div>
              </div>
            );
          })}
        </div>
      )}

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[220px]">
            <Search className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search restaurant name, slug or city..."
              className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="rounded-xl border border-slate-200 px-3 py-2 text-sm"
          >
            <option value="">All Statuses</option>
            <option value="active">Active</option>
            <option value="suspended">Suspended</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-slate-200 text-xs uppercase text-slate-500">
              <tr>
                <th className="py-3 px-3">Restaurant</th>
                <th className="py-3 px-3">Owner</th>
                <th className="py-3 px-3">Orders / Revenue</th>
                <th className="py-3 px-3">Plan</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 px-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {restaurants.map((r) => (
                <tr key={r._id}>
                  <td className="py-3 px-3">
                    <p className="font-bold text-slate-900">{r.name}</p>
                    <p className="font-mono text-xs text-slate-500">/menu/{r.slug}</p>
                  </td>
                  <td className="py-3 px-3">
                    <p className="text-slate-800">{r.ownerId?.name}</p>
                    <p className="text-xs text-slate-500">{r.ownerId?.email}</p>
                  </td>
                  <td className="py-3 px-3">
                    <p className="font-semibold text-slate-800">{r.orderCount} orders</p>
                    <p className="text-xs text-slate-500">₹{Number(r.revenue || 0).toFixed(0)}</p>
                  </td>
                  <td className="py-3 px-3">
                    <select
                      value={r.planTier}
                      onChange={(e) => handlePlanChange(r._id, e.target.value)}
                      className="rounded-lg border border-slate-200 px-2 py-1 text-xs font-bold"
                    >
                      <option value="FREE">FREE</option>
                      <option value="BASIC">BASIC</option>
                      <option value="PRO">PRO</option>
                    </select>
                  </td>
                  <td className="py-3 px-3">
                    <StatusBadge status={r.status} />
                  </td>
                  <td className="py-3 px-3 text-right">
                    <button
                      type="button"
                      onClick={() => handleStatusToggle(r)}
                      className={`rounded-lg px-3 py-1.5 text-xs font-bold ${
                        r.status === 'active'
                          ? 'bg-rose-50 text-rose-700 hover:bg-rose-100'
                          : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                      }`}
                    >
                      {r.status === 'active' ? 'Suspend' : 'Activate'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
