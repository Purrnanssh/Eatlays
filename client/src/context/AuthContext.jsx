import { useState, useEffect } from 'react';
import axios from 'axios';
import { AuthContext } from './auth';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkUser = async () => {
      const token = localStorage.getItem('eatlays_token');
      // Purge any legacy client-side demo bypass state
      localStorage.removeItem('eatlays_demo_user');

      if (token && !token.startsWith('demo-')) {
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        try {
          const { data } = await axios.get('/api/auth/me');
          setUser(data);
        } catch (error) {
          console.warn('Session verification failed:', error.message);
          localStorage.removeItem('eatlays_token');
          delete axios.defaults.headers.common['Authorization'];
          setUser(null);
        }
      } else if (token) {
        localStorage.removeItem('eatlays_token');
        delete axios.defaults.headers.common['Authorization'];
      }
      setLoading(false);
    };
    checkUser();
  }, []);

  const login = async (email, password) => {
    const { data } = await axios.post('/api/auth/login', { email, password });
    localStorage.setItem('eatlays_token', data.token);
    localStorage.removeItem('eatlays_demo_user');
    axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
    setUser(data);
    return data;
  };

  const register = async (userData) => {
    const { data } = await axios.post('/api/auth/register', userData);
    localStorage.setItem('eatlays_token', data.token);
    localStorage.removeItem('eatlays_demo_user');
    axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
    setUser(data);
    return data;
  };

  const updateUser = (updatedData) => {
    setUser((prev) => (prev ? { ...prev, ...updatedData } : updatedData));
  };

  const logout = () => {
    localStorage.removeItem('eatlays_token');
    localStorage.removeItem('eatlays_demo_user');
    delete axios.defaults.headers.common['Authorization'];
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout, updateUser }}>
      {children}
    </AuthContext.Provider>
  );
};
