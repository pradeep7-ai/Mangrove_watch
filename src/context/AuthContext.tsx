import React, { createContext, useContext, useState, useEffect } from 'react';

export interface UserProfile {
  name: string;
  email: string;
  role: string;
  institution: string;
}

interface AuthContextType {
  user: UserProfile | null;
  login: (email: string, name?: string) => void;
  logout: () => void;
  isLoggedIn: boolean;
}

const AuthContext = createContext<AuthContextType>({
  user: null,
  login: () => {},
  logout: () => {},
  isLoggedIn: false,
});

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const stored = localStorage.getItem('mangrovewatch_user');
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  const login = (email: string, name = 'Dr. Ananya Sharma') => {
    const newUser: UserProfile = {
      name,
      email,
      role: 'Lead Coastal Ecologist',
      institution: 'National Coastal Vulnerability Research Wing',
    };
    setUser(newUser);
    try {
      localStorage.setItem('mangrovewatch_user', JSON.stringify(newUser));
    } catch (err) {
      console.warn(err);
    }
  };

  const logout = () => {
    setUser(null);
    try {
      localStorage.removeItem('mangrovewatch_user');
    } catch (err) {
      console.warn(err);
    }
  };

  return (
    <AuthContext.Provider value={{ user, login, logout, isLoggedIn: !!user }}>
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => useContext(AuthContext);
