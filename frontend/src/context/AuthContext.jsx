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

      try {
        if (!initialBootstrapPromise) {
          initialBootstrapPromise = authService.refresh();
        }
        const res = await initialBootstrapPromise;
        if (isMounted && res?.accessToken) {
          setToken(res.accessToken);
          if (res.user) {
            setUser(res.user);
          } else {
            const meRes = await authService.getMe();
            if (isMounted && meRes?.user) {
              setUser(meRes.user);
            }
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
    const res = await authService.login(email, password);
    setUser(res.user);
    setToken(res.accessToken);
    return res;
  };

  const register = async (userData) => {
    initialBootstrapPromise = null;
    const res = await authService.register(userData);
    setUser(res.user);
    setToken(res.accessToken);
    return res;
  };

  const logout = async () => {
    initialBootstrapPromise = null;
    await authService.logout();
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
