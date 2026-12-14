import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import authService from '../services/auth.service.js';
import { TOKEN_KEY, USER_KEY } from '../services/api.js';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    try {
      const cached = localStorage.getItem(USER_KEY);
      return cached ? JSON.parse(cached) : null;
    } catch {
      return null;
    }
  });
  const [token, setToken] = useState(() => localStorage.getItem(TOKEN_KEY));
  const [initializing, setInitializing] = useState(Boolean(localStorage.getItem(TOKEN_KEY)));

  const persist = useCallback((nextToken, nextUser) => {
    if (nextToken) localStorage.setItem(TOKEN_KEY, nextToken);
    else localStorage.removeItem(TOKEN_KEY);

    if (nextUser) localStorage.setItem(USER_KEY, JSON.stringify(nextUser));
    else localStorage.removeItem(USER_KEY);

    setToken(nextToken || null);
    setUser(nextUser || null);
  }, []);

  // Validate a cached token on first load
  useEffect(() => {
    let cancelled = false;
    const stored = localStorage.getItem(TOKEN_KEY);
    if (!stored) {
      setInitializing(false);
      return undefined;
    }

    (async () => {
      try {
        const res = await authService.me();
        if (!cancelled) {
          persist(stored, res.data.user);
        }
      } catch {
        if (!cancelled) persist(null, null);
      } finally {
        if (!cancelled) setInitializing(false);
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [persist]);

  const login = useCallback(async (credentials) => {
    const res = await authService.login(credentials);
    persist(res.data.token, res.data.user);
    return res.data.user;
  }, [persist]);

  const register = useCallback(async (payload) => {
    const res = await authService.register(payload);
    persist(res.data.token, res.data.user);
    return res.data.user;
  }, [persist]);

  const logout = useCallback(async () => {
    try {
      await authService.logout();
    } catch {
      /* stateless JWT — ignore network errors on logout */
    }
    persist(null, null);
  }, [persist]);

  const updateUser = useCallback((nextUser) => {
    persist(localStorage.getItem(TOKEN_KEY), nextUser);
  }, [persist]);

  const value = useMemo(
    () => ({
      user,
      token,
      initializing,
      isAuthenticated: Boolean(token && user),
      isAdmin: user?.role === 'ADMIN',
      login,
      register,
      logout,
      updateUser,
    }),
    [user, token, initializing, login, register, logout, updateUser],
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within an AuthProvider');
  return ctx;
}

export default AuthContext;
