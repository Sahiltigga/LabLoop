import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import authService from '../services/authService';
import { setAuthHandlers, clearAccessToken } from '../services/api';

const AuthContext = createContext(null);

// Shared promise deduplicates React StrictMode double-mount refresh calls in dev
let initialBootstrapPromise = null;

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [accessToken, setToken] = useState(null);
  const [loading, setLoading] = useState(true);

  const clearAuthState = useCallback(() => {
    clearAccessToken();
    setUser(null);
    setToken(null);
  }, []);

  useEffect(() => {
    setAuthHandlers({
      onTokenRefreshed: (newToken, refreshedUser) => {
        setToken(newToken);
        if (refreshedUser) {
          setUser(refreshedUser);
        }
      },
      onAuthFailure: () => {
        clearAuthState();
      },
    });
  }, [clearAuthState]);

  useEffect(() => {
    let isMounted = true;

    const initAuth = async () => {
      // Remove any legacy localStorage token entries from earlier builds
      localStorage.removeItem('labloop_token');
      localStorage.removeItem('labloop_user');

      const perfStart = performance.now();
      console.debug('[AuthInit] Starting authentication initialization');

      try {
        if (!initialBootstrapPromise) {
          initialBootstrapPromise = authService.refresh();
        }
        const res = await initialBootstrapPromise;
        console.debug('[AuthInit] Refresh completed in', performance.now() - perfStart, 'ms', res ? 'with data' : 'no session');

        if (isMounted && res?.accessToken) {
          setToken(res.accessToken);
          // The refresh endpoint already returns the user - no need for separate /auth/me call
          if (res.user) {
            setUser(res.user);
          }
        }
      } catch {
        // No active HttpOnly refresh cookie or session expired -> unauthenticated
        if (isMounted) {
          clearAuthState();
        }
      } finally {
        if (isMounted) {
          setLoading(false);
          console.debug('[AuthInit] Total initialization time:', performance.now() - perfStart, 'ms');
        }
      }
    };

    initAuth();

    return () => {
      isMounted = false;
    };
  }, [clearAuthState]);

  const login = async (email, password) => {
    initialBootstrapPromise = null;
    const perfStart = performance.now();
    console.debug('[AuthLogin] Starting login request');
    const res = await authService.login(email, password);
    console.debug('[AuthLogin] Login completed in', performance.now() - perfStart, 'ms');
    setUser(res.user);
    setToken(res.accessToken);
    return res;
  };

  const register = async (userData) => {
    initialBootstrapPromise = null;
    const perfStart = performance.now();
    console.debug('[AuthRegister] Starting registration request');
    const res = await authService.register(userData);
    console.debug('[AuthRegister] Registration completed in', performance.now() - perfStart, 'ms');
    setUser(res.user);
    setToken(res.accessToken);
    return res;
  };

  const logout = async () => {
    initialBootstrapPromise = null;
    const perfStart = performance.now();
    console.debug('[AuthLogout] Starting logout request');
    await authService.logout();
    console.debug('[AuthLogout] Logout completed in', performance.now() - perfStart, 'ms');
    clearAuthState();
  };

  const updateCurrentUser = (updatedUser) => {
    setUser(updatedUser);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token: accessToken,
        accessToken,
        isAuthenticated: !!user && !!accessToken,
        role: user?.role,
        loading,
        login,
        register,
        logout,
        updateCurrentUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};

export default AuthContext;
