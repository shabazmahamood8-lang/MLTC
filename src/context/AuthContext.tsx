import React, { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { apiRequest, setAuthToken } from '../lib/api';

export type UserRole = 'super_admin' | 'admin' | 'accountant' | 'mentor' | 'student';

export interface AuthUser {
  _id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  emailVerified: boolean;
  isActive: boolean;
  smsConsent: boolean;
  avatarUrl?: string;
}

export interface StudentProfile {
  _id: string;
  studentCode: string;
  address?: string;
  educationLevel?: string;
  targetCountry?: string;
}

export interface BootstrapStatus {
  hasAdmin: boolean;
  requiresPasscode: boolean;
  smtpConfigured: boolean;
}

interface AuthContextValue {
  user: AuthUser | null;
  studentProfile: StudentProfile | null;
  bootstrapStatus: BootstrapStatus;
  loading: boolean;
  theme: 'light' | 'dark';
  toggleTheme: () => void;
  refreshUser: () => Promise<void>;
  refreshBootstrap: () => Promise<void>;
  loginWithToken: (token: string, user: AuthUser) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [studentProfile, setStudentProfile] = useState<StudentProfile | null>(null);
  const [bootstrapStatus, setBootstrapStatus] = useState<BootstrapStatus>({
    hasAdmin: true,
    requiresPasscode: false,
    smtpConfigured: false,
  });
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<'light' | 'dark'>(() => {
    try {
      return localStorage.getItem('mltc_theme') === 'dark' ? 'dark' : 'light';
    } catch {
      return 'light';
    }
  });

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    try {
      localStorage.setItem('mltc_theme', theme);
    } catch {
      // ignore storage failure
    }
  }, [theme]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));
  }, []);

  const refreshBootstrap = useCallback(async () => {
    try {
      const status = await apiRequest<BootstrapStatus>('/api/auth/bootstrap-status');
      setBootstrapStatus(status);
    } catch {
      // ignore
    }
  }, []);

  const refreshUser = useCallback(async () => {
    try {
      const data = await apiRequest<{ user: AuthUser; studentProfile: StudentProfile | null }>('/api/auth/me');
      setUser(data.user);
      setStudentProfile(data.studentProfile);
    } catch {
      setUser(null);
      setStudentProfile(null);
    }
  }, []);

  useEffect(() => {
    (async () => {
      await Promise.all([refreshBootstrap(), refreshUser()]);
      setLoading(false);
    })();
  }, [refreshBootstrap, refreshUser]);

  const loginWithToken = useCallback((token: string, nextUser: AuthUser) => {
    setAuthToken(token);
    setUser(nextUser);
    void refreshUser();
  }, [refreshUser]);

  const logout = useCallback(async () => {
    try {
      await apiRequest('/api/auth/logout', { method: 'POST' });
    } catch {
      // ignore
    }
    setAuthToken(null);
    setUser(null);
    setStudentProfile(null);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        user,
        studentProfile,
        bootstrapStatus,
        loading,
        theme,
        toggleTheme,
        refreshUser,
        refreshBootstrap,
        loginWithToken,
        logout,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
