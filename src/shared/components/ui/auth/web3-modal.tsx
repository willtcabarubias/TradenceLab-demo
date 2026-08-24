import { useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { X, Loader } from "lucide-react";

const EthereumIcon = () => (
  <svg viewBox="0 0 256 417" className="w-5 h-5" xmlns="http://www.w3.org/2000/svg">
    <path fill="#343434" d="M127.961 0l-2.795 9.5v275.668l2.795 2.79 127.962-75.638L127.961 0z" />
    <path fill="#8C8C8C" d="M127.962 0L0 212.32l127.962 75.639V154.158L127.962 0z" />
    <path fill="#3C3C3B" d="M127.961 312.187l-1.575 1.92v98.199l1.575 4.601L256 236.587l-128.039 75.6z" />
    <path fill="#8C8C8C" d="M127.962 416.905v-104.72L0 236.585l127.962 180.32z" />
    <path fill="#141414" d="M127.961 287.958l127.96-75.637-127.96-58.162v133.799z" />
    <path fill="#393939" d="M0 212.32l127.96 75.638v-133.8L0 212.32z" />
  </svg>
);

const SolanaIcon = () => (
  <svg viewBox="0 0 397.7 311.7" className="w-5 h-5" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <linearGradient id="solGrad" gradientUnits="userSpaceOnUse" x1="360.879" y1="351.455" x2="141.213" y2="-69.294" gradientTransform="matrix(1 0 0 -1 0 314)">
        <stop offset="0" stopColor="#9945FF" />
        <stop offset="1" stopColor="#14F195" />
      </linearGradient>
    </defs>
    <path fill="url(#solGrad)" d="M64.6 237.9c2.4-2.4 5.7-3.8 9.2-3.8h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5c-5.8 0-8.7-7-4.6-11.1l62.7-62.7zM64.6 3.8C67 .4 70.4-1 73.8-1h317.4c5.8 0 8.7 7 4.6 11.1l-62.7 62.7c-2.4 2.4-5.7 3.8-9.2 3.8H6.5C.7 76.6-2.2 69.6 2 65.5L64.6 3.8zM389.8 118.7c-2.4-2.4-5.7-3.8-9.2-3.8H63.2c-5.8 0-8.7 7-4.6 11.1l62.7 62.7c2.4 2.4 5.7 3.8 9.2 3.8h317.4c5.8 0 8.7-7 4.6-11.1l-62.7-62.7z" />
  </svg>
);

interface Web3ModalProps {
  open: boolean;
  onClose: () => void;
  onEthereum?: () => Promise<void>;
  onSolana?: () => Promise<void>;
}

export function Web3Modal({ open, onClose, onEthereum, onSolana }: Web3ModalProps) {
  const [busy, setBusy] = useState<"ethereum" | "solana" | null>(null);
  const [error, setError] = useState("");

  const run = async (fn: (() => Promise<void>) | undefined, chain: "ethereum" | "solana") => {
    if (!fn || busy) return;
    setBusy(chain);
    setError("");
    try {
      await fn();
    } catch (err: any) {
      setError(err?.message || "Wallet sign-in failed. Please try again.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <AnimatePresence>
      {open && (
        <motion.div
          className="fixed inset-0 z-50 flex items-center justify-center px-4"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.15 }}
        >
          <div className="absolute inset-0 bg-black/60 backdrop-blur-sm" onClick={onClose} />
          <motion.div
            className="relative w-full max-w-[340px] rounded-2xl border border-[#1E1E1E] bg-[#0E0E0E] p-5 shadow-2xl"
            initial={{ opacity: 0, scale: 0.94, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.96, y: 8 }}
            transition={{ duration: 0.18, ease: "easeOut" }}
          >
            <div className="flex items-center justify-between mb-1">
              <h3 className="font-riosark text-lg tracking-tight text-[#EDEDED]">Sign in with Web3</h3>
              <button
                type="button"
                onClick={onClose}
                className="p-1.5 rounded-full text-[#6A6A6A] hover:text-[#EDEDED] hover:bg-white/5 transition-all cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <p className="text-xs text-[#6A6A6A] mb-4">Pick your wallet network</p>

            <div className="flex flex-col gap-2.5">
              <button
                type="button"
                disabled={!!busy}
                onClick={() => run(onEthereum, "ethereum")}
                className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3.5 transition-all hover:bg-white/[0.08] hover:border-white/20 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {busy === "ethereum" ? (
                  <Loader className="w-5 h-5 animate-spin text-[#EDEDED]" />
                ) : (
                  <EthereumIcon />
                )}
                <div className="text-left">
                  <div className="text-sm font-semibold text-[#EDEDED]">Ethereum</div>
                  <div className="text-[11px] text-[#6A6A6A]">MetaMask, Rabby, Coinbase Wallet</div>
                </div>
              </button>

              <button
                type="button"
                disabled={!!busy}
                onClick={() => run(onSolana, "solana")}
                className="group flex items-center gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-3.5 transition-all hover:bg-white/[0.08] hover:border-white/20 cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed"
              >
                {busy === "solana" ? (
                  <Loader className="w-5 h-5 animate-spin text-[#EDEDED]" />
                ) : (
                  <SolanaIcon />
                )}
                <div className="text-left">
                  <div className="text-sm font-semibold text-[#EDEDED]">Solana</div>
                  <div className="text-[11px] text-[#6A6A6A]">Phantom, Solflare, Backpack</div>
                </div>
              </button>
            </div>

            {error && <p className="mt-3 text-xs text-red-400 leading-relaxed">{error}</p>}
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}