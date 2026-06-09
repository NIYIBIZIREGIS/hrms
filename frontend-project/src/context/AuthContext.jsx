import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import * as authApi from '../api/authApi';

const AuthContext = createContext(null);

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const navigate = useNavigate();

  const restoreSession = useCallback(async () => {
    try {
      const res = await authApi.getMe();
      setUser(res.data.user || res.data);
    } catch {
      setUser(null);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  const login = async (data) => {
    const res = await authApi.login({ UserName: data.username, Password: data.password });
    setUser(res.data.user || res.data);
    toast.success(`Welcome back, ${res.data.user?.UserName || 'User'}!`);
    navigate('/dashboard');
  };

  const register = async (data) => {
    const payload = {
      UserName: data.username,
      Email: data.email,
      Password: data.password,
      SecurityQuestions: [
        { question: "What is your mother's maiden name?", answer: data.securityAnswer1 },
        { question: "What is your pet's name?", answer: data.securityAnswer2 }
      ]
    };
    await authApi.register(payload);
    toast.success('Account request submitted! An admin will review and approve your account.');
    navigate('/login');
  };

  const logout = async () => {
    try {
      await authApi.logout();
    } catch {
      //
    }
    setUser(null);
    localStorage.removeItem('user');
    toast.success('You have been logged out successfully.');
    navigate('/login');
  };

  const isAdmin = user?.Role === 'Admin';
  const isEmployee = user?.Role === 'Employee';
  const canCreate = isAdmin || isEmployee;
  const canEdit = isAdmin || isEmployee;
  const canDelete = isAdmin;
  const canManageUsers = isAdmin;

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, isAdmin, isEmployee, canCreate, canEdit, canDelete, canManageUsers }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

export default AuthContext;
