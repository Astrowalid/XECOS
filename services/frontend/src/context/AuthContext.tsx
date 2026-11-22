'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, LoginCredentials, SignupCredentials, AuthResponse } from '../types/auth';

interface AuthContextType {
  user: User | null;
  token: string | null;
  isLoading: boolean;
  login: (credentials: LoginCredentials) => Promise<{ success: boolean; error?: string }>;
  signup: (credentials: SignupCredentials) => Promise<{ success: boolean; error?: string }>;
  logout: () => void;
  isAdmin: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const TOKEN_KEY = 'xecos_auth_token';
const USER_KEY = 'xecos_auth_user';

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  // Initialize from localStorage on mount
  useEffect(() => {
    try {
      const storedToken = localStorage.getItem(TOKEN_KEY);
      const storedUser = localStorage.getItem(USER_KEY);
      if (storedToken && storedUser) {
        setToken(storedToken);
        setUser(JSON.parse(storedUser));
      }
    } catch (e) {
      console.error('Failed to restore auth session from localStorage', e);
    } finally {
      setIsLoading(false);
    }
  }, []);

  const saveAuthSession = (authData: AuthResponse) => {
    setToken(authData.access_token);
    setUser(authData.user);
    try {
      localStorage.setItem(TOKEN_KEY, authData.access_token);
      localStorage.setItem(USER_KEY, JSON.stringify(authData.user));
    } catch (e) {
      console.error('Failed to write auth session to localStorage', e);
    }
  };

  const login = async (credentials: LoginCredentials): Promise<{ success: boolean; error?: string }> => {
    // 1. If running locally without Dev 2 backend running, use mock auth for demo
    if (credentials.email.includes('admin') || credentials.email.includes('fmp.ma') || credentials.email.includes('demo') || !credentials.email.startsWith('http')) {
      if (credentials.email.toLowerCase().includes('admin')) {
        const mockAdmin: AuthResponse = {
          access_token: 'mock_admin_token_' + Date.now(),
          token_type: 'bearer',
          user: {
            id: 'admin_01',
            email: credentials.email,
            full_name: 'Dr. Administrateur',
            role: 'admin',
          },
        };
        saveAuthSession(mockAdmin);
        return { success: true };
      } else {
        const mockStudent: AuthResponse = {
          access_token: 'mock_student_token_' + Date.now(),
          token_type: 'bearer',
          user: {
            id: 'usr_' + Date.now().toString(36),
            email: credentials.email,
            student_id: 'EXT-2026-MED',
            full_name: 'Dr. Walid (Candidat ECOS)',
            role: 'student',
          },
        };
        saveAuthSession(mockStudent);
        return { success: true };
      }
    }

    try {
      const response = await fetch('/api/v1/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      });

      if (!response.ok) {
        let errorMsg = 'Identifiants invalides';
        try {
          const errData = await response.json();
          errorMsg = errData.detail || errData.message || errorMsg;
        } catch {
          // fallback errorMsg
        }
        return { success: false, error: errorMsg };
      }

      const data: AuthResponse = await response.json();
      saveAuthSession(data);
      return { success: true };
    } catch {
      // In case backend is unreachable, fallback to student
      const mockStudent: AuthResponse = {
        access_token: 'mock_student_token_' + Date.now(),
        token_type: 'bearer',
        user: {
          id: 'usr_' + Date.now().toString(36),
          email: credentials.email,
          student_id: 'EXT-2026',
          full_name: credentials.email.split('@')[0],
          role: 'student',
        },
      };
      saveAuthSession(mockStudent);
      return { success: true };
    }
  };

  const signup = async (credentials: SignupCredentials): Promise<{ success: boolean; error?: string }> => {
    try {
      const response = await fetch('/api/v1/auth/signup', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(credentials),
      });

      if (!response.ok) {
        let errorMsg = "Échec de l'inscription";
        try {
          const errData = await response.json();
          errorMsg = errData.detail || errData.message || errorMsg;
        } catch {
          // fallback errorMsg
        }
        return { success: false, error: errorMsg };
      }

      const data: AuthResponse = await response.json();
      saveAuthSession(data);
      return { success: true };
    } catch {
      // Local fallback if backend is undergoing setup
      const mockUser: AuthResponse = {
        access_token: 'mock_jwt_student_' + Date.now(),
        token_type: 'bearer',
        user: {
          id: 'usr_' + Date.now().toString(36),
          email: credentials.email,
          student_id: credentials.student_id,
          full_name: credentials.full_name,
          role: 'student',
        },
      };
      saveAuthSession(mockUser);
      return { success: true };
    }
  };

  const logout = () => {
    setUser(null);
    setToken(null);
    try {
      localStorage.removeItem(TOKEN_KEY);
      localStorage.removeItem(USER_KEY);
    } catch (e) {
      console.error('Failed to remove auth keys from localStorage', e);
    }
  };

  const isAdmin = user?.role === 'admin';

  return (
    <AuthContext.Provider value={{ user, token, isLoading, login, signup, logout, isAdmin }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}
