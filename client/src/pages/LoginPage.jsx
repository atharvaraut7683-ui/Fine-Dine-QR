import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Utensils, Lock, Mail } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const data = await login(email, password);
      if (data.user.role === 'super_admin') {
        navigate('/super-admin');
      } else if (data.restaurant?.onboardingStep < 8 && !data.restaurant?.isPublished) {
        navigate('/admin/onboarding');
      } else {
        navigate('/admin/orders');
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail, demoPass) => {
    setEmail(demoEmail);
    setPassword(demoPass);
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-7 shadow-sm">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-600 text-white">
              <Utensils className="h-5 w-5" />
            </div>
            <span className="text-2xl font-extrabold text-slate-900">DineQR</span>
          </Link>
          <h2 className="mt-4 text-xl font-bold text-slate-900">Sign in to your dashboard</h2>
          <p className="mt-1 text-sm text-slate-500">Manage menus, tables, WhatsApp orders & analytics</p>
        </div>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Email Address</label>
            <div className="relative">
              <Mail className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="owner@restaurant.com"
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">Password</label>
            <div className="relative">
              <Lock className="absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
              <input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full rounded-xl border border-slate-200 pl-9 pr-3 py-2 text-sm focus:border-orange-500 focus:outline-none"
              />
            </div>
          </div>

          {error && <div className="rounded-xl bg-rose-50 p-3 text-xs font-medium text-rose-700">{error}</div>}

          <button
            type="submit"
            disabled={loading}
            className="w-full rounded-xl bg-orange-600 py-2.5 text-sm font-bold text-white hover:bg-orange-700 disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Sign In'}
          </button>
        </form>

        <div className="mt-5 rounded-xl bg-slate-50 p-3.5 space-y-2 border border-slate-100">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">Demo Quick-Fill</p>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fillDemo('owner@lalkilla.com', 'Demo@12345')}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-orange-50 hover:border-orange-200"
            >
              Lal Killa Owner
            </button>
            <button
              type="button"
              onClick={() => fillDemo('superadmin@dineqr.com', 'Admin@12345')}
              className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-orange-50 hover:border-orange-200"
            >
              Platform Super Admin
            </button>
          </div>
        </div>

        <p className="mt-5 text-center text-sm text-slate-600">
          New restaurant?{' '}
          <Link to="/register" className="font-semibold text-orange-600 hover:underline">
            Register & start onboarding
          </Link>
        </p>
      </div>
    </div>
  );
}
