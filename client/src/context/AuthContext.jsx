import React, { createContext, useContext, useState, useEffect } from 'react';
import api from '../api/axios';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [loading, setLoading] = useState(true);

  // Hydrate user session on mount if token exists
  useEffect(() => {
    const initializeAuth = async () => {
      const storedToken = localStorage.getItem('token');
      if (!storedToken) {
        setLoading(false);
        return;
      }

      try {
        const response = await api.get('/auth/me');
        if (response.data?.success && response.data?.user) {
          setUser(response.data.user);
          setToken(storedToken);
        } else {
          // Invalidate corrupted session
          localStorage.removeItem('token');
          setUser(null);
          setToken(null);
        }
      } catch (error) {
        localStorage.removeItem('token');
        setUser(null);
        setToken(null);
      } finally {
        setLoading(false);
      }
    };

    initializeAuth();
  }, []);

  // Listen for auth-expired event from axios response interceptor
  useEffect(() => {
    const handleAuthExpired = () => {
      setToken(null);
      setUser(null);
    };
    window.addEventListener('auth-expired', handleAuthExpired);
    return () => window.removeEventListener('auth-expired', handleAuthExpired);
  }, []);

  // Helper: extract accurate error message without misreporting HTTP 404/405/500 as unreachable server
  const formatAuthError = (error, fallback) => {
    if (error.response?.data?.message) {
      return error.response.data.message;
    }
    if (error.response?.status) {
      return `${fallback} (HTTP ${error.response.status}).`;
    }
    return import.meta.env.DEV
      ? 'Cannot connect to backend server. Please verify the backend is running on port 5000.'
      : 'Unable to reach the backend server. It may be waking up—please wait a moment and try again.';
  };

  // Login handler
  const login = async (email, password) => {
    try {
      const response = await api.post('/auth/login', { email, password });
      const { token: receivedToken, user: receivedUser } = response.data;

      localStorage.setItem('token', receivedToken);
      setToken(receivedToken);
      setUser(receivedUser);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: formatAuthError(error, 'Login failed'),
        isNetworkError: !error.response,
      };
    }
  };

  // Signup handler
  const signup = async (name, email, password) => {
    try {
      const response = await api.post('/auth/signup', { name, email, password });
      const { token: receivedToken, user: receivedUser } = response.data;

      localStorage.setItem('token', receivedToken);
      setToken(receivedToken);
      setUser(receivedUser);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: formatAuthError(error, 'Signup failed'),
        isNetworkError: !error.response,
      };
    }
  };

  // Google login handler
  const googleLogin = async (tokenPayload) => {
    try {
      let body;
      if (typeof tokenPayload === 'string') {
        if (tokenPayload.split('.').length === 3) {
          body = { credential: tokenPayload };
        } else {
          body = { accessToken: tokenPayload };
        }
      } else {
        body = tokenPayload;
      }
      const response = await api.post('/auth/google', body);
      const { token: receivedToken, user: receivedUser } = response.data;

      localStorage.setItem('token', receivedToken);
      setToken(receivedToken);
      setUser(receivedUser);

      return { success: true };
    } catch (error) {
      return {
        success: false,
        message: formatAuthError(error, 'Google login failed'),
        isNetworkError: !error.response,
      };
    }
  };

  // Logout handler
  const logout = () => {
    localStorage.removeItem('token');
    setToken(null);
    setUser(null);
  };

  // Update local user state
  const updateUser = (updatedUserData) => {
    setUser((prev) => (prev ? { ...prev, ...updatedUserData } : updatedUserData));
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        isAuthenticated: !!user,
        login,
        signup,
        googleLogin,
        googleAuth: googleLogin,
        logout,
        updateUser,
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
