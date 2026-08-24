import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import LandingPage from './LandingPage/LandingPage';
import { LoginPage } from './pages/auth/LoginPage';
import { AuthCallbackPage } from './pages/auth/AuthCallbackPage';
import { LegalPage } from './pages/LegalPage';
import MainApp from './main-app';

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, loading, session } = useAuth() as any;
  // Hybrid-safe: require both user identity AND valid session token.
  // AuthContext already server-validates with getUser(); if token was revoked
  // the user will have been cleared and we bounce to /login, never to onboarding.
  if (loading) return <div className="flex items-center justify-center min-h-screen bg-[#0a0a0a]"><p className="text-white/60 text-sm">Loading...</p></div>;
  if (!user || !session) return <Navigate to="/login" replace />;
  return <>{children}</>;
}

function GuestOnlyRoute({ children }: { children: React.ReactNode }) {
  const { user, session, loading } = useAuth() as any;
  if (loading) return <div className="flex items-center justify-center min-h-screen bg-[#0a0a0a]"><p className="text-white/60 text-sm">Loading...</p></div>;
  if (user && session) return <Navigate to="/app" replace />;
  return <>{children}</>;
}

function App() {
  return (
    <Routes>
      <Route path="/" element={<GuestOnlyRoute><LandingPage /></GuestOnlyRoute>} />
      <Route path="/login" element={<GuestOnlyRoute><LoginPage /></GuestOnlyRoute>} />
      <Route path="/signup" element={<Navigate to="/login" replace />} />
      <Route path="/terms" element={<LegalPage title="Terms of Service" body={"Placeholder — full terms coming soon.\n\nBy using TradenceLab you agree to use the service responsibly. Trading involves risk and past performance does not guarantee future results."} />} />
      <Route path="/privacy" element={<LegalPage title="Privacy Policy" body={"Placeholder — full policy coming soon.\n\nWe only store what's needed to run the service: your auth identity and your Binance API keys (encrypted, read-only). We never sell your data."} />} />
      <Route path="/auth/callback" element={<AuthCallbackPage />} />
      <Route path="/app" element={<ProtectedRoute><MainApp /></ProtectedRoute>} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}

export default App;
