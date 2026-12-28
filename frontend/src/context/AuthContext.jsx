import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import api from '../api/client';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(() => {
    try {
      const saved = localStorage.getItem('pms_user');
      return saved ? JSON.parse(saved) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem('pms_token') || null);
  const [loading, setLoading] = useState(true);

  const clearSession = useCallback(() => {
    localStorage.removeItem('pms_token');
    localStorage.removeItem('pms_user');
    setToken(null);
    setUser(null);
  }, []);

  const persistSession = useCallback((newToken, newUser) => {
    localStorage.setItem('pms_token', newToken);
    localStorage.setItem('pms_user', JSON.stringify(newUser));
    setToken(newToken);
    setUser(newUser);
  }, []);

  useEffect(() => {
    const handleUnauthorized = () => clearSession();
    window.addEventListener('pms:unauthorized', handleUnauthorized);
    return () => window.removeEventListener('pms:unauthorized', handleUnauthorized);
  }, [clearSession]);

  useEffect(() => {
    let active = true;
    const verify = async () => {
      if (!token) {
        if (active) setLoading(false);
        return;
      }
      try {
        const res = await api.get('/auth/me');
        if (active) {
          setUser(res.data.user);
          localStorage.setItem('pms_user', JSON.stringify(res.data.user));
        }
      } catch {
        if (active) clearSession();
      } finally {
        if (active) setLoading(false);
      }
    };
    verify();
    return () => {
      active = false;
    };
  }, [token, clearSession]);

  const login = async (email, password) => {
    const res = await api.post('/auth/login', { email, password });
    persistSession(res.data.token, res.data.user);
    return res.data.user;
  };

  const register = async (name, email, password) => {
    const res = await api.post('/auth/register', { name, email, password });
    persistSession(res.data.token, res.data.user);
    return res.data.user;
  };

  const logout = () => {
    clearSession();
  };

  const updateUser = (updatedUser) => {
    setUser(updatedUser);
    localStorage.setItem('pms_user', JSON.stringify(updatedUser));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: Boolean(user && token),
        login,
        register,
        logout,
        updateUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
