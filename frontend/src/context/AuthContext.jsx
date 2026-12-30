import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authAPI } from '../services/api';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(() => Boolean(localStorage.getItem('bizflow_token')));

  const logout = useCallback(() => {
    localStorage.removeItem('bizflow_token');
    localStorage.removeItem('bizflow_user');
    setUser(null);
  }, []);

  useEffect(() => {
    if (!localStorage.getItem('bizflow_token')) return;
    let active = true;
    authAPI.getMe()
      .then(({ data }) => { if (active) setUser(data.user); })
      .catch(() => { if (active) logout(); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [logout]);

  const login = async (email, password) => {
    const {data} = await authAPI.login({ email, password });
    localStorage.setItem('bizflow_token', data.token);
    setUser(data.user);
    return data.user;
  };

  const register = async (data) => {
    const res = await authAPI.register(data);
    const { token, user: userData } = res.data;
    localStorage.setItem('bizflow_token', token);
    setUser(userData);
    return userData;
  };

  const googleLogin = async (credential) => {
    const res = await authAPI.googleLogin(credential);
    const { token, user: userData } = res.data;
    localStorage.setItem('bizflow_token', token);
    setUser(userData);
    return userData;
  };

  const updateUser = (updatedUser) => {
    const merged = { ...user, ...updatedUser };
    setUser(merged);
  };

  const isAdmin = () => user?.role === 'admin';
  const isStaff = () => user?.role === 'staff';
  const isCustomer = () => user?.role === 'customer';
  const hasRole = (...roles) => roles.includes(user?.role);

  return (
    <AuthContext.Provider value={{ user, loading, login, register, googleLogin, logout, updateUser, isAdmin, isStaff, isCustomer, hasRole }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};
