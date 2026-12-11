import { useState, useEffect } from 'react';
import { TrendingUp, ShoppingBag, IndianRupee, Star, XCircle } from 'lucide-react';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { RevenueBarChart, HorizontalRankList } from '../../components/AnalyticsCharts';

export function AnalyticsPage() {
  const { settings } = useAuth();
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  const currency = settings?.currencySymbol || '₹';

  useEffect(() => {
    api
      .get('/engagement/analytics')
      .then((res) => setData(res.data.data))
      .finally(() => setLoading(false));
  }, []);

  if (loading) return <div className="py-12 text-center text-sm text-slate-500">Loading restaurant analytics...</div>;
  if (!data) return null;

  const s = data.summary;
  const kpis = [
    { label: "Today's Revenue", value: `${currency}${s.todayRevenue.toFixed(0)}`, sub: `${s.todayOrders} orders today`, icon: IndianRupee },
    { label: 'Weekly Revenue', value: `${currency}${s.weeklyRevenue.toFixed(0)}`, sub: `${s.weeklyOrders} orders (7d)`, icon: TrendingUp },
    { label: 'Monthly Revenue', value: `${currency}${s.monthlyRevenue.toFixed(0)}`, sub: `Avg order ${currency}${s.averageOrderValue}`, icon: ShoppingBag },
    { label: 'Rating & Cancellations', value: `${s.averageRating || '—'} ★`, sub: `${s.totalReviews} reviews · ${s.cancelledOrders} cancelled`, icon: s.cancelledOrders > 0 ? XCircle : Star },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-slate-900">Restaurant Analytics</h2>
        <p className="text-sm text-slate-500">Real-time tenant-isolated revenue, dish popularity & table insights.</p>
      </div>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpis.map((k) => {
          const Icon = k.icon;
          return (
            <div key={k.label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between text-slate-500">
                <span className="text-xs font-semibold uppercase tracking-wider">{k.label}</span>
                <Icon className="h-4 w-4 text-orange-600" />
              </div>
              <div className="mt-2 text-2xl font-extrabold text-slate-900">{k.value}</div>
              <p className="mt-1 text-xs text-slate-500">{k.sub}</p>
            </div>
          );
        })}
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm">
        <h3 className="text-base font-bold text-slate-900 mb-2">7-Day Revenue Trend</h3>
        <RevenueBarChart data={data.dailyRevenueSeries} currencySymbol={currency} />
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Popular Dishes</h3>
          <HorizontalRankList
            items={data.popularDishes}
            labelKey="name"
            valueKey="revenue"
            countKey="quantitySold"
            currencySymbol={currency}
            emptyText="No dish orders yet."
          />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Best-Performing Categories</h3>
          <HorizontalRankList
            items={data.categoryPerformance}
            labelKey="category"
            valueKey="revenue"
            countKey="itemsSold"
            currencySymbol={currency}
            emptyText="No category sales yet."
          />
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <h3 className="text-sm font-bold text-slate-900 mb-4">Most-Used Tables</h3>
          <HorizontalRankList
            items={data.mostUsedTables}
            labelKey="table"
            valueKey="revenue"
            countKey="orders"
            currencySymbol={currency}
            emptyText="No table orders yet."
          />
        </div>
      </div>
    </div>
  );
}
