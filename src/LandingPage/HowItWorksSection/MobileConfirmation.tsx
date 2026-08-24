import { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, Eye, EyeOff, Check, AlertCircle, Lock, ChevronLeft } from 'lucide-react';

export function MobileConfirmation() {
  const [apiKey, setApiKey] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [consent, setConsent] = useState(false);
  const [step, setStep] = useState<'input' | 'confirming' | 'success'>('input');

  const handleSubmit = () => {
    if (!apiKey || !consent) return;
    setStep('confirming');
    setTimeout(() => setStep('success'), 1200);
  };

  return (
    <div className="w-full max-w-[200px] mx-auto">
      <div className="relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-16 h-4 bg-[#1a1a1a] rounded-b-xl z-10" />
        <div className="bg-[#1a1a1a] rounded-[2rem] p-1.5 shadow-2xl">
          <div className="bg-[#0a0a0a] rounded-[1.5rem] overflow-hidden border border-white/5">
            <div className="flex items-center justify-between px-4 pt-6 pb-2">
              <span className="text-[8px] text-white/30">9:41</span>
              <div className="flex items-center gap-1">
                <div className="w-3 h-1.5 border border-white/30 rounded-sm"><div className="w-2 h-full bg-emerald-400 rounded-sm" /></div>
              </div>
            </div>

            <div className="px-3 pb-4 min-h-[320px] flex flex-col">
              {step === 'input' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex-1">
                  <div className="flex items-center gap-2 mb-4">
                    <ChevronLeft className="w-3 h-3 text-white/30" />
                    <div className="flex items-center gap-1.5">
                      <Shield className="w-3 h-3 text-[#ffb000]" />
                      <span className="text-[9px] text-white font-medium">Connect Platform</span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 p-2 rounded-lg border border-white/10 bg-white/5 mb-4">
                    <div className="w-6 h-6 rounded bg-white/10 flex items-center justify-center">
                      <span className="text-[8px] text-white font-bold">B</span>
                    </div>
                    <div>
                      <span className="text-[9px] text-white block">Binance</span>
                      <span className="text-[7px] text-white/30">Crypto Exchange</span>
                    </div>
                  </div>

                  <div className="mb-3">
                    <label className="text-[8px] text-white/40 uppercase tracking-wider block mb-1.5">API Key</label>
                    <div className="relative">
                      <input
                        type={showKey ? 'text' : 'password'}
                        value={apiKey}
                        onChange={(e) => setApiKey(e.target.value)}
                        placeholder="Enter your API key"
                        className="w-full px-2.5 py-2 pr-8 text-[9px] bg-white/5 border border-white/10 rounded-lg text-white placeholder:text-white/20 outline-none focus:border-[#ffb000]/50 font-mono"
                      />
                      <button onClick={() => setShowKey(!showKey)} className="absolute right-2 top-1/2 -translate-y-1/2 text-white/30 hover:text-white/50">
                        {showKey ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                      </button>
                    </div>
                  </div>

                  <div className="p-2 rounded-lg bg-[#ffb000]/5 border border-[#ffb000]/10 mb-3">
                    <div className="flex items-start gap-1.5">
                      <AlertCircle className="w-3 h-3 text-[#ffb000] mt-0.5 flex-shrink-0" />
                      <p className="text-[7px] text-[#ffb000]/80 leading-relaxed">Only read-only permissions required. No withdrawal or trade execution access needed.</p>
                    </div>
                  </div>

                  <label className="flex items-start gap-2 mb-4 cursor-pointer">
                    <div onClick={() => setConsent(!consent)} className={`w-3 h-3 rounded border flex-shrink-0 mt-0.5 flex items-center justify-center transition-colors ${consent ? 'bg-[#ffb000] border-[#ffb000]' : 'border-white/20'}`}>
                      {consent && <Check className="w-2 h-2 text-black" />}
                    </div>
                    <span className="text-[7px] text-white/40 leading-relaxed">I authorize TradenceLab to access my trading data for monitoring purposes only.</span>
                  </label>

                  <button onClick={handleSubmit} disabled={!apiKey || !consent} className={`w-full py-2 rounded-lg text-[9px] font-medium transition-all ${apiKey && consent ? 'bg-[#ffb000] text-black hover:bg-[#ffb000]/90' : 'bg-white/10 text-white/30 cursor-not-allowed'}`}>
                    Connect & Monitor
                  </button>

                  <div className="flex items-center justify-center gap-1 mt-3">
                    <Lock className="w-2 h-2 text-white/20" />
                    <span className="text-[7px] text-white/20">Encrypted connection</span>
                  </div>
                </motion.div>
              )}

              {step === 'confirming' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="flex-1 flex flex-col items-center justify-center">
                  <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }} className="w-8 h-8 border-2 border-[#ffb000]/20 border-t-[#ffb000] rounded-full mb-3" />
                  <p className="text-[9px] text-white/70 mb-1">Connecting...</p>
                  <p className="text-[7px] text-white/30">Verifying API credentials</p>
                </motion.div>
              )}

              {step === 'success' && (
                <motion.div initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }} className="flex-1 flex flex-col items-center justify-center">
                  <motion.div initial={{ scale: 0 }} animate={{ scale: 1 }} transition={{ type: 'spring', stiffness: 200 }} className="w-12 h-12 rounded-full bg-[#ffb000]/10 flex items-center justify-center mb-3">
                    <Check className="w-6 h-6 text-[#ffb000]" />
                  </motion.div>
                  <p className="text-xs text-white font-medium mb-1">Connected!</p>
                  <p className="text-[8px] text-white/40 text-center mb-4">TradenceLab is now monitoring your Binance account</p>
                  <div className="w-full p-2 rounded-lg border border-white/10 bg-white/5">
                    <div className="flex items-center gap-2">
                      <div className="w-5 h-5 rounded-full bg-emerald-400/10 flex items-center justify-center"><Shield className="w-3 h-3 text-emerald-400" /></div>
                      <div>
                        <span className="text-[8px] text-white block">Guardrails Active</span>
                        <span className="text-[7px] text-white/30">Monitoring your trades</span>
                      </div>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>

            <div className="flex justify-center pb-2">
              <div className="w-16 h-1 bg-white/10 rounded-full" />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
