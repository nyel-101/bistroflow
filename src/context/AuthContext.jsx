import { createContext, useContext, useState } from 'react';
import { api } from '../services/api';

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(() => {
    const saved = localStorage.getItem('fb_user');
    return saved ? JSON.parse(saved) : null;
  });

  const login = async (email, password) => {
    const res = await api.auth.login({ email, password });
    localStorage.setItem('fb_jwt_token', res.accessToken);
    localStorage.setItem('fb_user', JSON.stringify(res.user));
    setUser(res.user);
    return res.user;
  };

  const register = async (payload) => api.auth.register(payload);

  const logout = () => {
    localStorage.removeItem('fb_jwt_token');
    localStorage.removeItem('fb_user');
    setUser(null);
  };

  return (
    <AuthContext.Provider value={{ user, isAuthenticated: !!user, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  return useContext(AuthContext);
}
