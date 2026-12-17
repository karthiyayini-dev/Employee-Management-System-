import React, { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import { api, ensureCsrfToken, setUnauthorizedHandler } from '../services/apiClient';

const AuthContext = createContext(null);

export function normalizeRole(role) {
  if (!role) return '';
  return String(role).replace(/^ROLE_/, '').toUpperCase();
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearUser = useCallback(() => {
    setUser(null);
  }, []);

  useEffect(() => {
    setUnauthorizedHandler(clearUser);
    return () => setUnauthorizedHandler(null);
  }, [clearUser]);

  const refreshUser = useCallback(async () => {
    try {
      const me = await api.get('/api/auth/me', { skipAuthRedirect: true });
      setUser(me);
      return me;
    } catch {
      setUser(null);
      return null;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    ensureCsrfToken().catch(() => {});
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (email, password) => {
    await ensureCsrfToken();
    const loggedIn = await api.post(
      '/api/auth/login',
      { email, password },
      { skipAuthRedirect: true }
    );
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const requestAdminOtp = useCallback(async (email) => {
    await ensureCsrfToken();
    return api.post(
      '/api/auth/admin/request-otp',
      { email },
      { skipAuthRedirect: true }
    );
  }, []);

  const verifyAdminOtp = useCallback(async (email, otp) => {
    await ensureCsrfToken();
    const loggedIn = await api.post(
      '/api/auth/admin/verify-otp',
      { email, otp },
      { skipAuthRedirect: true }
    );
    setUser(loggedIn);
    return loggedIn;
  }, []);

  const logout = useCallback(async () => {
    try {
      await api.post('/api/auth/logout', {}, { skipAuthRedirect: true });
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(() => {
    const role = normalizeRole(user?.role);
    return {
      user,
      loading,
      isAuthenticated: Boolean(user),
      role,
      isAdmin: role === 'ADMIN',
      isEmployee: role === 'EMPLOYEE',
      login,
      requestAdminOtp,
      verifyAdminOtp,
      logout,
      refreshUser,
    };
  }, [user, loading, login, requestAdminOtp, verifyAdminOtp, logout, refreshUser]);

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
