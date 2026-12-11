import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import {
  LayoutDashboard,
  UtensilsCrossed,
  QrCode,
  ClipboardList,
  Gamepad2,
  MapPin,
  BarChart3,
  CreditCard,
  LogOut,
  ExternalLink,
  Menu,
  X,
  Sparkles,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const NAV_ITEMS = [
  { to: '/admin/onboarding', label: 'Setup Wizard', icon: Sparkles },
  { to: '/admin/orders', label: 'Live Orders', icon: ClipboardList },
  { to: '/admin/menu', label: 'Menu & Dishes', icon: UtensilsCrossed },
  { to: '/admin/tables', label: 'Tables & QR Codes', icon: QrCode },
  { to: '/admin/engagement', label: 'Quizzes & Offers', icon: Gamepad2 },
  { to: '/admin/tourist', label: 'Tourist Info & Reviews', icon: MapPin },
  { to: '/admin/analytics', label: 'Analytics', icon: BarChart3 },
  { to: '/admin/billing', label: 'Settings & Billing', icon: CreditCard },
];

export function AdminLayout() {
  const { user, restaurant, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const sidebarContent = (
    <div className="flex h-full flex-col bg-slate-900 text-slate-100">
      <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
        <div className="flex items-center gap-2.5">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-orange-600 text-white font-bold">
            <LayoutDashboard className="h-5 w-5" />
          </div>
          <div>
            <div className="text-base font-bold tracking-tight text-white">DineQR</div>
            <div className="text-[11px] text-slate-400 truncate max-w-[140px]">
              {restaurant?.name || 'Restaurant Admin'}
            </div>
          </div>
        </div>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden rounded-lg p-1 text-slate-400 hover:bg-slate-800"
        >
          <X className="h-5 w-5" />
        </button>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-orange-600 text-white shadow-sm'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`
              }
            >
              <Icon className="h-4 w-4 shrink-0" />
              <span>{item.label}</span>
            </NavLink>
          );
        })}
      </nav>

      <div className="border-t border-slate-800 p-4 space-y-3">
        {restaurant?.slug && (
          <a
            href={`/menu/${restaurant.slug}`}
            target="_blank"
            rel="noreferrer"
            className="flex w-full items-center justify-between rounded-xl bg-slate-800 px-3.5 py-2.5 text-xs font-semibold text-orange-300 hover:bg-slate-700"
          >
            <span>Open Public Menu</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}
        <div className="flex items-center justify-between px-1">
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-white">{user?.name}</p>
            <p className="truncate text-[11px] text-slate-400">{user?.email}</p>
          </div>
          <button
            type="button"
            onClick={handleLogout}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-rose-400"
            title="Logout"
          >
            <LogOut className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-slate-50">
      <aside className="hidden lg:block lg:w-64 lg:shrink-0">{sidebarContent}</aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div className="w-64 shrink-0">{sidebarContent}</div>
          <div className="flex-1 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
        </div>
      )}

      <div className="flex flex-1 flex-col min-w-0">
        <header className="sticky top-0 z-30 flex items-center justify-between border-b border-slate-200 bg-white px-4 py-3 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden rounded-lg border border-slate-200 p-2 text-slate-600"
              aria-label="Open navigation"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div>
              <h1 className="text-sm sm:text-base font-bold text-slate-900">
                {restaurant?.name || 'DineQR Workspace'}
              </h1>
              <p className="text-xs text-slate-500">
                Slug: <span className="font-mono text-slate-700">/menu/{restaurant?.slug}</span> ·{' '}
                <span className={restaurant?.isPublished ? 'text-emerald-600 font-semibold' : 'text-amber-600 font-semibold'}>
                  {restaurant?.isPublished ? 'Published Live' : 'Draft (Unpublished)'}
                </span>
              </p>
            </div>
          </div>

          <span className="rounded-full bg-orange-50 px-3 py-1 text-xs font-bold text-orange-700 border border-orange-200">
            {restaurant?.planTier || 'FREE'} PLAN
          </span>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl w-full mx-auto">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
