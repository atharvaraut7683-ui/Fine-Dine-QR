import { useState, useEffect, useCallback } from 'react';
import { RefreshCw, Wifi, WifiOff, Clock } from 'lucide-react';
import { io } from 'socket.io-client';
import api from '../../services/api';
import { useAuth } from '../../context/AuthContext';
import { StatusBadge } from '../../components/StatusBadge';

const STATUSES = ['All', 'Pending', 'Accepted', 'Preparing', 'Ready', 'Served', 'Completed', 'Cancelled'];

export function OrdersPage() {
  const { token, settings } = useAuth();
  const [orders, setOrders] = useState([]);
  const [statusCounts, setStatusCounts] = useState({});
  const [filterStatus, setFilterStatus] = useState('All');
  const [socketConnected, setSocketConnected] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const currency = settings?.currencySymbol || '₹';

  const fetchOrders = useCallback(async () => {
    try {
      const qs = filterStatus !== 'All' ? `?status=${encodeURIComponent(filterStatus)}` : '';
      const res = await api.get(`/orders${qs}`);
      setOrders(res.data.data.orders || []);
      setStatusCounts(res.data.data.statusCounts || {});
      setError('');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [filterStatus]);

  useEffect(() => {
    fetchOrders();
  }, [fetchOrders]);

  // Real-time Socket.IO connection with graceful fallback to 15s polling (for serverless deployments)
  useEffect(() => {
    const socketUrl = import.meta.env.VITE_SOCKET_URL;
    let socket = null;

    if (socketUrl && token) {
      try {
        socket = io(socketUrl, {
          auth: { token },
          transports: ['websocket', 'polling'],
          reconnectionAttempts: 3,
        });
        socket.on('connect', () => setSocketConnected(true));
        socket.on('disconnect', () => setSocketConnected(false));
        socket.on('connect_error', () => setSocketConnected(false));
        socket.on('order:created', () => fetchOrders());
        socket.on('order:updated', () => fetchOrders());
      } catch {
        setSocketConnected(false);
      }
    }

    const pollInterval = setInterval(fetchOrders, 15000);
    return () => {
      clearInterval(pollInterval);
      if (socket) socket.disconnect();
    };
  }, [token, fetchOrders]);

  const handleStatusChange = async (orderId, nextStatus) => {
    try {
      await api.patch(`/orders/${orderId}/status`, { status: nextStatus });
      fetchOrders();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">Order Management</h2>
          <p className="text-sm text-slate-500">Track table orders from Pending to Completed.</p>
        </div>

        <div className="flex items-center gap-3">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
              socketConnected ? 'bg-emerald-50 text-emerald-700' : 'bg-slate-100 text-slate-600'
            }`}
            title="Auto-polls every 15s even in serverless environments"
          >
            {socketConnected ? <Wifi className="h-3.5 w-3.5" /> : <WifiOff className="h-3.5 w-3.5" />}
            {socketConnected ? 'Live Socket' : 'Auto-Sync (15s)'}
          </span>
          <button
            type="button"
            onClick={fetchOrders}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Refresh
          </button>
        </div>
      </div>

      {/* Status Filter Pills */}
      <div className="flex flex-wrap gap-2">
        {STATUSES.map((st) => {
          const count =
            st === 'All'
              ? Object.values(statusCounts).reduce((a, b) => a + b, 0)
              : statusCounts[st] || 0;
          return (
            <button
              type="button"
              key={st}
              onClick={() => setFilterStatus(st)}
              className={`rounded-full px-3.5 py-1.5 text-xs font-semibold transition ${
                filterStatus === st
                  ? 'bg-orange-600 text-white'
                  : 'bg-white border border-slate-200 text-slate-700 hover:bg-slate-50'
              }`}
            >
              {st} ({count})
            </button>
          );
        })}
      </div>

      {error && <div className="rounded-xl bg-rose-50 border border-rose-200 px-4 py-3 text-xs font-semibold text-rose-700">{error}</div>}

      {loading ? (
        <div className="py-12 text-center text-sm text-slate-500">Loading orders...</div>
      ) : orders.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-slate-200 bg-white py-14 text-center text-sm text-slate-500">
          No orders found for this filter.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {orders.map((order) => (
            <div key={order._id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm space-y-4">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-sm font-bold text-slate-900">{order.orderNumber}</span>
                    <span className="rounded-lg bg-orange-50 px-2 py-0.5 text-xs font-bold text-orange-800">
                      {order.tableLabel || `Table ${order.tableNumber}`}
                    </span>
                  </div>
                  <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
                    <Clock className="h-3 w-3" /> {new Date(order.createdAt).toLocaleString()}
                    {order.customerName ? ` · ${order.customerName}` : ''}
                    {order.customerPhone ? ` (${order.customerPhone})` : ''}
                  </p>
                </div>
                <StatusBadge status={order.status} />
              </div>

              <div className="rounded-xl bg-slate-50 p-3 space-y-1.5">
                {order.items.map((item, idx) => (
                  <div key={idx} className="flex items-start justify-between text-sm">
                    <div>
                      <span className="font-semibold text-slate-800">
                        {item.name} × {item.quantity}
                      </span>
                      {item.variant?.name && <span className="text-xs text-slate-500"> ({item.variant.name})</span>}
                      {item.addOns?.length > 0 && (
                        <p className="text-[11px] text-slate-500">+ {item.addOns.map((a) => a.name).join(', ')}</p>
                      )}
                      {item.sauces?.length > 0 && (
                        <p className="text-[11px] text-slate-500">Sauce: {item.sauces.map((s) => s.name).join(', ')}</p>
                      )}
                      {item.specialInstructions && (
                        <p className="text-[11px] italic text-orange-700">Note: {item.specialInstructions}</p>
                      )}
                    </div>
                    <span className="font-semibold text-slate-900">
                      {currency}
                      {item.itemTotal.toFixed(2)}
                    </span>
                  </div>
                ))}
              </div>

              {order.specialInstructions && (
                <p className="rounded-lg bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  <strong>Instructions:</strong> {order.specialInstructions}
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                <div className="text-sm font-bold text-slate-900">
                  Total: {currency}
                  {order.totalAmount.toFixed(2)}
                </div>

                <select
                  value={order.status}
                  onChange={(e) => handleStatusChange(order._id, e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-slate-800 focus:border-orange-500 focus:outline-none"
                >
                  {STATUSES.filter((s) => s !== 'All').map((s) => (
                    <option key={s} value={s}>
                      {s}
                    </option>
                  ))}
                </select>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
