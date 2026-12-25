import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);
const TOKEN_KEY = 'carbonmap_token';
const GUEST_PREFS_KEY = 'carbonmap_guest_prefs';

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => {
    try { return localStorage.getItem(TOKEN_KEY) || ''; } catch { return ''; }
  });
  const [loading, setLoading] = useState(Boolean(token));
  const [guestPrefs, setGuestPrefs] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(GUEST_PREFS_KEY) || 'null') || {
        currency: 'INR',
        distanceUnit: 'km',
        weightUnit: 'kg',
        region: 'GLOBAL',
        consentExternalAi: false,
        optInLeaderboard: false,
        onboardingCompleted: false,
      };
    } catch {
      return { currency: 'INR', distanceUnit: 'km', weightUnit: 'kg', region: 'GLOBAL', consentExternalAi: false, optInLeaderboard: false, onboardingCompleted: false };
    }
  });

  const refreshUser = useCallback(async () => {
    if (!token) {
      setUser(null);
      setLoading(false);
      return;
    }
    try {
      setLoading(true);
      const res = await api.getMe();
      if (res?.success) setUser(res.user);
    } catch {
      // Token expired or invalid -> clear gracefully and fall back to guest mode
      try { localStorage.removeItem(TOKEN_KEY); } catch {}
      setToken('');
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, [token]);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (email, password) => {
    const res = await api.login({ email, password });
    if (res?.success && res.token) {
      try { localStorage.setItem(TOKEN_KEY, res.token); } catch {}
      setToken(res.token);
      setUser(res.user);
    }
    return res;
  }, []);

  const register = useCallback(async (name, email, password) => {
    const res = await api.register({ name, email, password });
    if (res?.success && res.token) {
      try { localStorage.setItem(TOKEN_KEY, res.token); } catch {}
      setToken(res.token);
      setUser(res.user);
    }
    return res;
  }, []);

  const logout = useCallback(() => {
    try { localStorage.removeItem(TOKEN_KEY); } catch {}
    setToken('');
    setUser(null);
  }, []);

  const updatePreferences = useCallback(async (prefs) => {
    if (user) {
      const res = await api.updateProfile({ preferences: { ...user.preferences, ...prefs } });
      if (res?.success) setUser(res.user);
      return res;
    }
    const merged = { ...guestPrefs, ...prefs };
    setGuestPrefs(merged);
    try { localStorage.setItem(GUEST_PREFS_KEY, JSON.stringify(merged)); } catch {}
    return { success: true, preferences: merged };
  }, [user, guestPrefs]);

  const activePreferences = user?.preferences || guestPrefs;

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        isAuthenticated: Boolean(user),
        loading,
        preferences: activePreferences,
        login,
        register,
        logout,
        refreshUser,
        updatePreferences,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}

