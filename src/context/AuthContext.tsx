import { createContext, useContext, useState, useEffect, type ReactNode } from 'react';
import type { User, Session } from '@supabase/supabase-js';
import { mockUser, mockSession } from '@/mocks/mockData';

interface AuthContextType {
  user: User | null;
  session: Session | null;
  loading: boolean;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

const STORAGE_KEY = 'demo_tradencelab_session';

export function clearGhostStorage(): void {
  try { localStorage.removeItem('demo_tradencelab_session'); } catch {}
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [session, setSession] = useState<Session | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        setUser(parsed.user || mockUser);
        setSession(parsed.session || mockSession);
      } catch {
        setUser(mockUser as any);
        setSession(mockSession as any);
      }
    }
    setLoading(false);
    const handler = () => {
      localStorage.removeItem(STORAGE_KEY);
      setUser(null);
      setSession(null);
    };
    window.addEventListener('tradencelab:auth-invalid' as any, handler as any);
    window.addEventListener('tradencelab:unauthorized' as any, handler as any);
    return () => {
      window.removeEventListener('tradencelab:auth-invalid' as any, handler as any);
      window.removeEventListener('tradencelab:unauthorized' as any, handler as any);
    };
  }, []);

  // Expose a helper for LoginPage to set demo session
  useEffect(() => {
    (window as any).demoLogin = (email: string) => {
      const demoU = { ...mockUser, email } as any;
      const demoS = { ...mockSession, user: demoU } as any;
      localStorage.setItem(STORAGE_KEY, JSON.stringify({ user: demoU, session: demoS }));
      setUser(demoU);
      setSession(demoS);
    };
    (window as any).demoLogout = () => {
      localStorage.removeItem(STORAGE_KEY);
      setUser(null);
      setSession(null);
    };
  }, []);

  const logout = async () => {
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
    setSession(null);
  };

  return (
    <AuthContext.Provider value={{ user, session, loading, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error('useAuth must be used within an AuthProvider');
  return context;
}
