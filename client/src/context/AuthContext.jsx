import React, { createContext, useContext, useState, useEffect } from 'react';
import { apiRequest } from '../api/client';

const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('reliefhub_token'));
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function loadUser() {
      if (!token) {
        setLoading(false);
        return;
      }
      try {
        const data = await apiRequest('/api/auth/me');
        setUser(data.user);
      } catch (err) {
        console.warn('[Auth] Failed to load user, clearing stale token');
        localStorage.removeItem('reliefhub_token');
        setToken(null);
        setUser(null);
      } finally {
        setLoading(false);
      }
    }
    loadUser();
  }, [token]);

  const login = async (identifier, password) => {
    const data = await apiRequest('/api/auth/login', {
      method: 'POST',
      body: { identifier, password }
    });
    localStorage.setItem('reliefhub_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data;
  };

  const register = async (formData) => {
    const data = await apiRequest('/api/auth/register', {
      method: 'POST',
      body: formData
    });
    localStorage.setItem('reliefhub_token', data.token);
    setToken(data.token);
    setUser(data.user);
    return data;
  };

  const switchRole = async (roleName) => {
    try {
      const data = await apiRequest('/api/auth/demo-login', {
        method: 'POST',
        body: { role: roleName }
      });
      localStorage.setItem('reliefhub_token', data.token);
      setToken(data.token);
      setUser(data.user);
      return data.user;
    } catch (err) {
      console.error('[Auth] Failed to switch demo role:', err);
      throw err;
    }
  };

  const logout = () => {
    localStorage.removeItem('reliefhub_token');
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, token, loading, login, register, switchRole, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
