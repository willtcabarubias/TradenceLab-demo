import { supabase } from './supabase';

const STATEMENT = 'Sign in to TradenceLab';

const isCancellation = (e: any): boolean => {
  const msg = String(e?.message || e?.name || '').toLowerCase();
  return msg.includes('rejected') || msg.includes('cancelled') || msg.includes('canceled') || msg.includes('not allowed');
};

export async function signInWithEthereumWallet(): Promise<void> {
  if (supabase === null) throw new Error('Supabase is not configured');

  if (typeof window === 'undefined' || !('ethereum' in window)) {
    throw new Error('No Ethereum wallet found. Install MetaMask, Rabby, or Coinbase Wallet to sign in.');
  }

  try {
    const { error } = await supabase.auth.signInWithWeb3({
      chain: 'ethereum',
      statement: STATEMENT,
    });
    if (error && !isCancellation(error)) throw error;
  } catch (err) {
    if (isCancellation(err)) return;
    throw err;
  }
}

export async function signInWithSolanaWallet(): Promise<void> {
  if (supabase === null) throw new Error('Supabase is not configured');

  if (typeof window === 'undefined' || !('solana' in window)) {
    throw new Error('No Solana wallet found. Install Phantom or Solflare to sign in.');
  }

  try {
    const { error } = await supabase.auth.signInWithWeb3({
      chain: 'solana',
      statement: STATEMENT,
    });
    if (error && !isCancellation(error)) throw error;
  } catch (err) {
    if (isCancellation(err)) return;
    throw err;
  }
}