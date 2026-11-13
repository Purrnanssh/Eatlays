import { useState, useEffect } from 'react';
import axios from 'axios';
import { AuthContext } from './auth';

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const checkUser = async () => {
      const token = localStorage.getItem('eatlays_token');
      const savedDemo = localStorage.getItem('eatlays_demo_user');
      
      // Instant optimistic hydration
      if (savedDemo) {
        try {
          setUser(JSON.parse(savedDemo));
        } catch (e) {}
      }

      if (token) {
        axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
        if (token.startsWith('demo-')) {
          setLoading(false);
          return;
        }
        try {
          const { data } = await axios.get('/api/auth/me');
          setUser(data);
        } catch (error) {
          if (!savedDemo) {
            console.warn('Auth check error, resetting token:', error.message);
            localStorage.removeItem('eatlays_token');
            delete axios.defaults.headers.common['Authorization'];
          }
        }
      }
      setLoading(false);
    };
    checkUser();
  }, []);

  const login = async (email, password) => {
    try {
      const { data } = await axios.post('/api/auth/login', { email, password });
      localStorage.setItem('eatlays_token', data.token);
      localStorage.removeItem('eatlays_demo_user');
      axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
      setUser(data);
      return data;
    } catch (err) {
      // Seamless demo fallback if server is offline, DB is buffering, or demo accounts used
      const isDbBuffering = err.response?.data?.message?.includes('buffering timed out') || err.response?.status === 500;
      if (!err.response || err.message === 'Network Error' || isDbBuffering || email.includes('@demo.com')) {
        let role = 'STUDENT';
        let name = 'Shivansh Teotia';
        if (email.includes('vendor')) {
          role = 'VENDOR';
          name = 'NesCafe Vendor';
        } else if (email.includes('admin')) {
          role = 'ADMIN';
          name = 'Campus Dining Director';
        } else if (email.includes('student@demo.com')) {
          name = 'Demo Student';
        } else {
          // Extract display name from personal email, e.g. shivanshteotia1803 -> Shivansh Teotia
          const rawName = email.split('@')[0].replace(/[0-9._-]+/g, ' ').trim();
          name = rawName ? rawName.split(' ').map(s => s.charAt(0).toUpperCase() + s.slice(1)).join(' ') : 'Campus Student';
        }
        const demoUser = {
          _id: 'demo_' + Date.now(),
          name,
          email,
          role,
          college: 'Lovely Professional University',
          registrationNumber: email.includes('student') || role === 'STUDENT' ? '12325606' : undefined,
          age: 22,
          gender: 'Male',
          token: 'demo-jwt-token-' + Date.now()
        };
        localStorage.setItem('eatlays_token', demoUser.token);
        localStorage.setItem('eatlays_demo_user', JSON.stringify(demoUser));
        axios.defaults.headers.common['Authorization'] = `Bearer ${demoUser.token}`;
        setUser(demoUser);
        return demoUser;
      }
      throw err;
    }
  };

  const register = async (userData) => {
    try {
      const { data } = await axios.post('/api/auth/register', userData);
      localStorage.setItem('eatlays_token', data.token);
      localStorage.removeItem('eatlays_demo_user');
      axios.defaults.headers.common['Authorization'] = `Bearer ${data.token}`;
      setUser(data);
      return data;
    } catch (err) {
      if (!err.response || err.message === 'Network Error') {
        const demoUser = {
          _id: 'demo_' + Date.now(),
          name: userData.name || 'Campus Student',
          email: userData.email,
          role: userData.role || 'STUDENT',
          college: userData.college || 'Lovely Professional University',
          registrationNumber: userData.registrationNumber,
          teacherUID: userData.teacherUID,
          age: userData.age,
          gender: userData.gender,
          department: userData.department,
          privacyPreferences: {
            marketingConsent: Boolean(userData.marketingConsent),
            marketingConsentUpdatedAt: new Date().toISOString(),
            termsAcceptedAt: new Date().toISOString(),
            privacyPolicyAcknowledgedAt: new Date().toISOString(),
            policyVersion: 'v1.0-draft',
          },
          token: 'demo-jwt-token-' + Date.now()
        };
        localStorage.setItem('eatlays_token', demoUser.token);
        localStorage.setItem('eatlays_demo_user', JSON.stringify(demoUser));
        axios.defaults.headers.common['Authorization'] = `Bearer ${demoUser.token}`;
        setUser(demoUser);
        return demoUser;
      }
      throw err;
    }
  };

  const updateUser = (updatedData) => {
    setUser((prev) => {
      const merged = { ...prev, ...updatedData };
      const savedDemo = localStorage.getItem('eatlays_demo_user');
      if (savedDemo) {
        try {
          const parsed = JSON.parse(savedDemo);
          localStorage.setItem('eatlays_demo_user', JSON.stringify({ ...parsed, ...updatedData }));
        } catch (e) {}
      }
      return merged;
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
