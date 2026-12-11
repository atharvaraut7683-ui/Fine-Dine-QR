import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('dineqr_token') || '');
  const [user, setUser] = useState(null);
  const [restaurant, setRestaurant] = useState(null);
  const [settings, setSettings] = useState(null);
  const [subscription, setSubscription] = useState(null);
  const [loading, setLoading] = useState(Boolean(localStorage.getItem('dineqr_token')));

  const refreshMe = useCallback(async () => {
    const activeToken = localStorage.getItem('dineqr_token');
    if (!activeToken) {
      setLoading(false);
      return null;
    }
    try {
      const res = await api.get('/auth/me');
      const data = res.data.data;
      setUser(data.user);
      setRestaurant(data.restaurant);
      setSettings(data.settings);
      setSubscription(data.subscription);
      return data;
    } catch {
      localStorage.removeItem('dineqr_token');
      setToken('');
      setUser(null);
      setRestaurant(null);
      setSettings(null);
      setSubscription(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (token) {
      refreshMe();
    } else {
      setLoading(false);
    }
  }, [token, refreshMe]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    const data = res.data.data;
    localStorage.setItem('dineqr_token', data.token);
    setToken(data.token);
    setUser(data.user);
    setRestaurant(data.restaurant);
    setSettings(data.settings);
    return data;
  };

  const register = async (payload) => {
    const res = await api.post('/auth/register', payload);
    const data = res.data.data;
    localStorage.setItem('dineqr_token', data.token);
    setToken(data.token);
    setUser(data.user);
    setRestaurant(data.restaurant);
    setSettings(data.settings);
    setSubscription(data.subscription);
    return data;
  };

  const logout = () => {
    localStorage.removeItem('dineqr_token');
    setToken('');
    setUser(null);
    setRestaurant(null);
    setSettings(null);
    setSubscription(null);
  };

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        restaurant,
        settings,
        subscription,
        loading,
        login,
        register,
        logout,
        refreshMe,
        setRestaurant,
        setSettings,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
