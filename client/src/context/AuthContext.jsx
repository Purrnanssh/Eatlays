import { useState, useEffect } from 'react';
import axios from 'axios';
import { AuthContext } from './auth';
import {
  DEMO_SESSION_PREFIX,
  authenticateDemoAccount,
  resolveDemoUserFromToken,
} from '../data/demoAccounts';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkUser = async () => {
      const token = localStorage.getItem('eatlays_token');

      if (token && token.startsWith(DEMO_SESSION_PREFIX)) {
        const demoUser = resolveDemoUserFromToken(token);
        if (demoUser) {
          delete axios.defaults.headers.common['Authorization'];
          setUser(demoUser);
          setLoading(false);
          return;
        }
        localStorage.removeItem('eatlays_token');
        localStorage.removeItem('eatlays_demo_user');
      } else if (token && !token.startsWith('demo-')) {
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
        localStorage.removeItem('eatlays_demo_user');
        delete axios.defaults.headers.common['Authorization'];
      }
      setLoading(false);
    };
    checkUser();
  }, []);

  const login = async (email, password) => {
    const demoResult = authenticateDemoAccount(email, password);
    if (demoResult.matchedEmail) {
      if (!demoResult.user) {
        const authErr = new Error('Invalid email or password');
        authErr.response = {
          status: 401,
          data: { message: 'Invalid email or password' },
        };
        throw authErr;
      }

      localStorage.setItem('eatlays_token', demoResult.token);
      localStorage.setItem('eatlays_demo_user', JSON.stringify(demoResult.user));
      delete axios.defaults.headers.common['Authorization'];
      setUser(demoResult.user);
      return demoResult.user;
    }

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
    setUser((prev) => {
      const next = prev ? { ...prev, ...updatedData } : updatedData;
      if (next?.isDemoAccount) {
        localStorage.setItem('eatlays_demo_user', JSON.stringify(next));
      }
      return next;
    });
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
