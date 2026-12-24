import { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { authApi, getStoredToken, setStoredToken } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => getStoredToken());
  const [user, setUser] = useState(null);
  const [providerProfile, setProviderProfile] = useState(null);
  const [loading, setLoading] = useState(Boolean(getStoredToken()));

  const clearSession = useCallback(() => {
    setStoredToken('');
    setToken('');
    setUser(null);
    setProviderProfile(null);
  }, []);

  const refreshUser = useCallback(async (overrideToken) => {
    const activeToken = overrideToken ?? getStoredToken();
    if (!activeToken) {
      clearSession();
      setLoading(false);
      return null;
    }

    try {
      const res = await authApi.me(activeToken);
      setUser(res.data.user);
      setProviderProfile(res.data.providerProfile || null);
      return res.data;
    } catch {
      clearSession();
      return null;
    } finally {
      setLoading(false);
    }
  }, [clearSession]);

  useEffect(() => {
    if (token) {
      refreshUser(token);
    } else {
      setLoading(false);
    }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const login = useCallback(async (credentials) => {
    const res = await authApi.login(credentials);
    const { token: nextToken, user: nextUser, providerProfile: nextProfile } = res.data;
    setStoredToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
    setProviderProfile(nextProfile || null);
    return nextUser;
  }, []);

  const register = useCallback(async (payload) => {
    const res = await authApi.register(payload);
    const { token: nextToken, user: nextUser, providerProfile: nextProfile } = res.data;
    setStoredToken(nextToken);
    setToken(nextToken);
    setUser(nextUser);
    setProviderProfile(nextProfile || null);
    return nextUser;
  }, []);

  const updateSessionToken = useCallback((nextToken) => {
    setStoredToken(nextToken);
    setToken(nextToken);
  }, []);

  const value = {
    token,
    user,
    providerProfile,
    loading,
    isAuthenticated: Boolean(user && token),
    login,
    register,
    logout: clearSession,
    refreshUser,
    setUser,
    setProviderProfile,
    updateSessionToken,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside <AuthProvider>.');
  }
  return ctx;
}
