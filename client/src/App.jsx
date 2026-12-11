import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth } from './context/AuthContext';
import { CartProvider } from './context/CartContext';

import { LandingPage } from './pages/LandingPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';
import { CustomerMenuPage } from './pages/public/CustomerMenuPage';

import { AdminLayout } from './layouts/AdminLayout';
import { OnboardingWizardPage } from './pages/admin/OnboardingWizardPage';
import { MenuManagerPage } from './pages/admin/MenuManagerPage';
import { TablesQrPage } from './pages/admin/TablesQrPage';
import { OrdersPage } from './pages/admin/OrdersPage';
import { EngagementAdminPage } from './pages/admin/EngagementAdminPage';
import { TouristAdminPage } from './pages/admin/TouristAdminPage';
import { AnalyticsPage } from './pages/admin/AnalyticsPage';
import { BillingSettingsPage } from './pages/admin/BillingSettingsPage';

import { SuperAdminLayout } from './layouts/SuperAdminLayout';
import { SuperAdminDashboard } from './pages/superadmin/SuperAdminDashboard';

function ProtectedRoute({ children, allowedRoles }) {
  const { user, loading } = useAuth();
  if (loading) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">Loading...</div>;
  }
  if (!user) return <Navigate to="/login" replace />;
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <Navigate to={user.role === 'super_admin' ? '/super-admin' : '/admin/orders'} replace />;
  }
  return children;
}

export default function App() {
  return (
    <AuthProvider>
      <CartProvider>
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<LandingPage />} />
            <Route path="/login" element={<LoginPage />} />
            <Route path="/register" element={<RegisterPage />} />
            <Route path="/menu/:slug" element={<CustomerMenuPage />} />

            <Route
              path="/admin"
              element={
                <ProtectedRoute allowedRoles={['restaurant_admin', 'staff']}>
                  <AdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<Navigate to="orders" replace />} />
              <Route path="onboarding" element={<OnboardingWizardPage />} />
              <Route path="orders" element={<OrdersPage />} />
              <Route path="menu" element={<MenuManagerPage />} />
              <Route path="tables" element={<TablesQrPage />} />
              <Route path="engagement" element={<EngagementAdminPage />} />
              <Route path="tourist" element={<TouristAdminPage />} />
              <Route path="analytics" element={<AnalyticsPage />} />
              <Route path="billing" element={<BillingSettingsPage />} />
            </Route>

            <Route
              path="/super-admin"
              element={
                <ProtectedRoute allowedRoles={['super_admin']}>
                  <SuperAdminLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<SuperAdminDashboard />} />
            </Route>

            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </BrowserRouter>
      </CartProvider>
    </AuthProvider>
  );
}
