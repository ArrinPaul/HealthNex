"use client";

import React, { createContext, useContext, useState, useEffect } from 'react';

import { UserRole as ConvexUserRole, ROLES } from '../../convex/roles';
export type UserRole = ConvexUserRole;

export interface User {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  location: string;
  verificationStatus: string;
  hasVerificationDoc?: boolean;
  verificationNote?: string | null;
  requestedRole?: string;
  onboardingCompleted?: boolean;
  dateOfBirth?: string;
  gender?: string;
  userLocation?: {
    latitude: number;
    longitude: number;
    address?: string;
    state?: string;
    district?: string;
  } | null;
  bloodGroup?: string;
  medicalConditions?: string[];
  occupation?: string;
  phone?: string;
}

// Public users get immediate access to their (limited) feature set — no admin
// approval needed. Only a request to become a health worker is gated: while
// that request is outstanding (not yet verified or rejected), the account is
// treated as unapproved and held on the pending-approval screen.
export function isAccountApproved(user: Pick<User, 'role' | 'requestedRole' | 'verificationStatus'> | null | undefined): boolean {
  if (!user) return false;
  if (user.role === ROLES.ADMIN || user.role === ROLES.HEALTH_WORKER) return true;

  const awaitingHealthWorkerApproval =
    user.requestedRole === ROLES.HEALTH_WORKER &&
    user.verificationStatus !== 'verified' &&
    user.verificationStatus !== 'rejected';

  return !awaitingHealthWorkerApproval;
}

interface AuthContextType {
  user: User | null;
  token: string | null;
  login: (email: string, password: string) => Promise<User>;
  register: (name: string, email: string, password: string, role: UserRole, location: string, verificationDoc?: string) => Promise<void>;
  logout: () => void;
  refreshUser: () => Promise<void>;
  isAuthenticated: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    const checkSession = async () => {
      // Only a 401/403 means "signed out". A slow or failing backend (5xx, network error) is retried first,
      // so a brief hiccup does not send people to the login page mid-task.
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const response = await fetch('/api/auth/me');
          if (response.ok) {
            const data = await response.json();
            setUser(data.user);
            if (data.token) setToken(data.token);
            setIsAuthenticated(true);
            break;
          }
          if (response.status === 401 || response.status === 403) {
            setUser(null);
            setToken(null);
            setIsAuthenticated(false);
            break;
          }
        } catch (error) {
          console.error('Session check failed:', error);
        }
        if (attempt < 2) await new Promise((r) => setTimeout(r, 1000));
      }
      setIsLoading(false);
    };

    checkSession();
  }, []);

  const refreshUser = async () => {
    try {
      const response = await fetch('/api/auth/me');
      if (response.ok) {
        const data = await response.json();
        setUser(data.user);
        if (data.token) setToken(data.token);
        setIsAuthenticated(true);
      } else if (response.status === 401 || response.status === 403) {
        setUser(null);
        setToken(null);
        setIsAuthenticated(false);
      }
    } catch {}
  };

  // The token the page holds lasts 15 minutes; ask for a fresh one every 10 while signed in.
  useEffect(() => {
    if (!isAuthenticated) return;
    const id = setInterval(() => { void refreshUser(); }, 10 * 60 * 1000);
    return () => clearInterval(id);
  }, [isAuthenticated]);

  const login = async (email: string, password: string): Promise<User> => {
    try {
      const response = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, password }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Login failed' }));
        throw new Error(errorData.error || 'Login failed');
      }

      const userData = await response.json();
      const loggedInUser: User = userData.user;
      const authToken = userData.token;
      
      setUser(loggedInUser);
      setToken(authToken);
      setIsAuthenticated(true);

      // Re-fetch full profile in background to get onboarding/location fields
      refreshUser();
      
      return loggedInUser;
    } catch (error) {
      console.error('Login error:', error);
      throw error;
    }
  };

  const register = async (name: string, email: string, password: string, role: UserRole, location: string, verificationDoc?: string) => {
    try {
      const response = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, email, password, role, location, verificationDoc }),
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({ error: 'Registration failed' }));
        throw new Error(errorData.error || 'Registration failed');
      }

      const userData = await response.json();
      const newUser = userData.user;
      const authToken = userData.token;
      
      setUser(newUser);
      setToken(authToken);
      setIsAuthenticated(true);
    } catch (error) {
      console.error('Registration error:', error);
      throw error;
    }
  };

  const logout = async () => {
    try {
      await fetch('/api/auth/logout', { method: 'POST' });
    } catch (error) {
      console.error('Logout error:', error);
    } finally {
      // Purge sensitive cached responses on logout
      if (typeof window !== 'undefined') {
        if ('serviceWorker' in navigator && navigator.serviceWorker.controller) {
          navigator.serviceWorker.controller.postMessage({ type: 'LOGOUT' });
        }
        if ('caches' in window) {
          try {
            const cacheNames = await window.caches.keys();
            await Promise.all(
              cacheNames
                .filter(
                  (name) =>
                    name === 'apis' ||
                    name.startsWith('serwist-apis') ||
                    name.includes('rsc') ||
                    name.includes('pages') ||
                    name.includes('next-data') ||
                    name.includes('others')
                )
                .map((name) => window.caches.delete(name).catch(() => false))
            );
          } catch (cacheErr) {
            console.error('Failed to purge caches on logout:', cacheErr);
          }
        }
      }

      setUser(null);
      setToken(null);
      setIsAuthenticated(false);
      // Hard navigation so the signed-out login page opens cleanly, without a callbackUrl for the page just left.
      if (typeof window !== 'undefined') window.location.assign('/login');
    }
  };

  return (
    <AuthContext.Provider value={{ user, token, login, register, logout, refreshUser, isAuthenticated }}>
      {!isLoading && children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}