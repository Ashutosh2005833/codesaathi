import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  fetchAuthProviders,
  fetchCurrentUser,
  loginAccount,
  logoutAccount,
  registerAccount,
} from '../services/api';

const AuthContext = createContext({
  user: null,
  providers: { googleEnabled: false, smtpEnabled: false },
  loading: true,
  login: async () => {},
  register: async () => {},
  logout: async () => {},
  refreshUser: async () => {},
  setUser: () => {},
});

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [providers, setProviders] = useState({ googleEnabled: false, smtpEnabled: false });
  const [loading, setLoading] = useState(true);

  const refreshUser = useCallback(async () => {
    try {
      const [meData, provData] = await Promise.all([
        fetchCurrentUser().catch(() => ({ user: null })),
        fetchAuthProviders().catch(() => ({ googleEnabled: false, smtpEnabled: false })),
      ]);
      setUser(meData?.user || null);
      setProviders(provData || { googleEnabled: false, smtpEnabled: false });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshUser();
  }, [refreshUser]);

  const login = useCallback(async (credentials) => {
    const data = await loginAccount(credentials);
    setUser(data.user);
    return data.user;
  }, []);

  const register = useCallback(async (payload) => {
    const data = await registerAccount(payload);
    setUser(data.user);
    return data.user;
  }, []);

  const logout = useCallback(async () => {
    await logoutAccount();
    setUser(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        providers,
        loading,
        login,
        register,
        logout,
        refreshUser,
        setUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
