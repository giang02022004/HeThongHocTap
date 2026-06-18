import React, { createContext, useState, useEffect, useContext } from 'react';
import api from '../api/axios';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const savedUser = JSON.parse(localStorage.getItem('user'));
    if (savedUser) {
      setUser(savedUser);
    }
    setLoading(false);
  }, []);

  const login = async (username, password) => {
    try {
      const response = await api.post('/auth/signin', { username, password });
      const userData = response.data;
      // Đảm bảo token không phải là chuỗi "undefined" hoặc "null"
      if (userData.token === "undefined" || userData.token === "null") {
        userData.token = null;
      }
      console.log('[AuthContext] Signin successful, user data received:', { ...userData, token: userData.token ? 'PRESENT' : 'MISSING' });
      localStorage.setItem('user', JSON.stringify(userData));
      setUser(userData);
      return userData;
    } catch (error) {
      throw error;
    }
  };

  const register = async (username, email, password) => {
    try {
      await api.post('/auth/signup', { username, email, password });
    } catch (error) {
      throw error;
    }
  };

  const logout = async () => {
    try {
       await api.post('/auth/signout');
    } catch (err) {
       console.error("Signout failed", err);
    } finally {
       localStorage.clear();
       setUser(null);
    }
  };

  const updateUser = (newData) => {
    const currentUser = JSON.parse(localStorage.getItem('user')) || {};
    const updatedUser = { ...currentUser, ...newData };
    localStorage.setItem('user', JSON.stringify(updatedUser));
    setUser(updatedUser);
    console.log('[AuthContext] User data updated and synced with token.');
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>
      {!loading && children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
