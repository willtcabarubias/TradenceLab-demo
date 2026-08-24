import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { supabase } from '../../services/supabase';

export function AuthCallbackPage() {
  const navigate = useNavigate();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const client = supabase;
    if (!client) {
      navigate('/login', { replace: true });
      return;
    }

    let redirected = false;

    const redirect = (path: string) => {
      if (!redirected) {
        redirected = true;
        navigate(path, { replace: true });
      }
    };

    const handleCallback = async () => {
      // Implicit flow: tokens are in the URL hash (#access_token=...&refresh_token=...)
      const hashParams = new URLSearchParams(window.location.hash.substring(1));
      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');

      if (accessToken && refreshToken) {
        // Establish session from tokens in URL
        const { error: sessionError } = await client.auth.setSession({
          access_token: accessToken,
          refresh_token: refreshToken,
        });

        if (sessionError) {
          console.error('[AuthCallback] setSession error:', sessionError);
          setError(sessionError.message || 'Failed to sign in. Please try again.');
          setTimeout(() => redirect('/signup'), 4000);
        } else {
          redirect('/app');
        }
      } else {
        // No tokens in URL — check if already authenticated
        const { data: { session } } = await client.auth.getSession();
        if (session) {
          redirect('/app');
        } else {
          // Also check query params (PKCE fallback in case flowType changes)
          const queryParams = new URLSearchParams(window.location.search);
          const code = queryParams.get('code');
          if (code) {
            const { error: exchangeError } = await client.auth.exchangeCodeForSession(code);
            if (!exchangeError) {
              redirect('/app');
              return;
            }
          }
          setError('No authentication tokens found. Please try signing up again.');
          setTimeout(() => redirect('/signup'), 4000);
        }
      }
    };

    handleCallback();

    // Timeout: if nothing happens after 10 seconds
    const timeout = setTimeout(() => {
      if (!redirected) {
        setError('Confirmation link is invalid or has expired. Please try signing up again.');
        setTimeout(() => redirect('/signup'), 4000);
      }
    }, 10000);

    return () => clearTimeout(timeout);
  }, [navigate]);

  return (
    <div className="flex items-center justify-center min-h-screen bg-[var(--lp-bg-primary)]">
      <div className="text-center">
        {!error ? (
          <>
            <div className="w-8 h-8 border-2 border-[var(--lp-accent)] border-t-transparent rounded-full animate-spin mx-auto mb-4" />
            <p className="text-white/60 text-sm font-space">Confirming your email...</p>
          </>
        ) : (
          <p className="text-red-400 text-sm font-space">{error}</p>
        )}
      </div>
    </div>
  );
}
