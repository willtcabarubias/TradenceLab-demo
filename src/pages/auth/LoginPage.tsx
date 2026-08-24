import { useNavigate } from 'react-router-dom';
import { supabase } from '../../services/supabase';
import { signInWithEthereumWallet, signInWithSolanaWallet } from '../../services/web3';
import { AuthPage } from '../../shared/components/ui/auth/auth-page';
import { Logo } from '../../shared/components/Logo';
import { detectUserTimezone, detectUserLocale } from '../../lib/format';

export function LoginPage() {
  const navigate = useNavigate();

  const handleGoogle = async () => {
    // Demo prototype: mock login
    const demoFn = (window as any).demoLogin;
    if (demoFn) { demoFn('demo@tradencelab.com'); navigate('/app'); return; }
    if (supabase === null) return;
    const client = supabase;
    await client.auth.signInWithOAuth({
      provider: 'google',
      options: { redirectTo: window.location.origin + '/auth/callback' },
    });
  };

  const handleX = async () => {
    const demoFn = (window as any).demoLogin;
    if (demoFn) { demoFn('demo@tradencelab.com'); navigate('/app'); return; }
    if (supabase === null) return;
    const client = supabase;
    await client.auth.signInWithOAuth({
      provider: 'x',
      options: { redirectTo: window.location.origin + '/auth/callback' },
    });
  };

  const handleEmail = async (email: string, password: string) => {
    // Demo prototype: accept demo@tradencelab.com / demo123 (prefilled) — any email for portfolio
    const demoFn = (window as any).demoLogin;
    if (demoFn) {
      const normalized = String(email || '').trim().toLowerCase();
      if (normalized && normalized.includes('@')) { demoFn(normalized); navigate('/app'); return; }
    }
    if (supabase === null) throw new Error('Supabase not configured — check VITE_SUPABASE_URL / VITE_SUPABASE_ANON_KEY');
    const client = supabase;
    const cleanEmail = String(email || '').trim().toLowerCase();
    if (!cleanEmail || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error('Please enter a valid email address');
    if (!password || password.length < 6) throw new Error('Please enter a password (at least 6 characters)');

    // Normal email + password login (no OTP, works in dev and production).
    const { error: signInErr } = await client.auth.signInWithPassword({
      email: cleanEmail,
      password,
    });

    if (signInErr) {
      const msg = String(signInErr.message || '').toLowerCase();
      // Treat "invalid login credentials" as a possible new user and attempt sign-up.
      if (msg.includes('invalid login credentials') || msg.includes('user not found') || msg.includes('no user found')) {
        const { error: signUpErr } = await client.auth.signUp({
          email: cleanEmail,
          password,
          options: {
            emailRedirectTo: window.location.origin + '/auth/callback',
            // Seed profile preferences via on_auth_user_created trigger
            data: {
              timezone: detectUserTimezone(),
              locale: detectUserLocale(),
            },
          },
        });
        if (signUpErr) {
          const sMsg = String(signUpErr.message || '').toLowerCase();
          // Account already exists → it was a wrong password, not a new user. Keep original error.
          if (sMsg.includes('already registered') || sMsg.includes('already been registered')) {
            const enriched = new Error(signInErr.message || 'Invalid login credentials');
            (enriched as any).status = (signInErr as any).status;
            (enriched as any).code = (signInErr as any).code;
            (enriched as any).raw = signInErr;
            throw enriched;
          }
          // Preserve full Supabase error for modal (Database error saving new user etc.)
          const enriched = new Error(signUpErr.message || 'Sign-up failed');
          (enriched as any).status = (signUpErr as any).status;
          (enriched as any).code = (signUpErr as any).code;
          (enriched as any).raw = signUpErr;
          try { console.error('[LoginPage.signUp error]', signUpErr) } catch {}
          throw enriched;
        }
        // If email confirmation is disabled, signUp returns a session and SIGNED_IN fires.
        const { data: afterSignup } = await client.auth.getSession();
        if (!afterSignup.session) {
          throw new Error('Account created. Check your email to confirm your address, then sign in.');
        }
        return;
      }
      const enrichedIn = new Error(signInErr.message || 'Sign-in failed');
      (enrichedIn as any).status = (signInErr as any).status;
      (enrichedIn as any).code = (signInErr as any).code;
      (enrichedIn as any).raw = signInErr;
      try { console.error('[LoginPage.signIn error]', signInErr) } catch {}
      throw enrichedIn;
    }
    // SIGNED_IN fires via onAuthStateChange; navigation handled by route guard.
  };

  const handlePasskey = async () => {
    if (supabase === null) return;
    const client = supabase;
    const { error } = await client.auth.signInWithPasskey();
    if (error) {
      const msg = String(error.message || '').toLowerCase();
      const cancelled = msg.includes('not allowed') || msg.includes('timed out') || msg.includes('cancel');
      if (cancelled) return;
      throw error;
    }
  };

  return (
    <AuthPage
      logo={<Logo size="auth" />}
      onGoogle={handleGoogle}
      onX={handleX}
      onEmail={handleEmail}
      onWeb3Ethereum={signInWithEthereumWallet}
      onWeb3Solana={signInWithSolanaWallet}
      onPasskey={handlePasskey}
      onBackToHome={() => navigate('/')}
    />
  );
}