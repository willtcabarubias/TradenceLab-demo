import { useState } from 'react';
import { motion } from 'framer-motion';
import { Shield, ChevronRight, Check } from 'lucide-react';

const platforms = [
  { id: 'binance', name: 'Binance', icon: '/binance.svg', status: 'popular', description: 'Crypto exchange' },
  { id: 'mt5', name: 'MetaTrader 5', icon: '/MetaTrader_5.svg', status: null, description: 'Forex & CFDs' },
];

export function SystemDashboard() {
  const [selectedPlatform, setSelectedPlatform] = useState<string | null>(null);
  const [step, setStep] = useState<'select' | 'connecting' | 'connected'>('select');

  const handleConnect = (platformId: string) => {
    setSelectedPlatform(platformId);
    setStep('connecting');
    setTimeout(() => setStep('connected'), 1500);
  };

  return (
    <div className="w-full">
      <div className="relative max-w-lg mx-auto">
        <div className="bg-[#1a1a1a] rounded-t-lg p-1">
          <div className="flex items-center justify-center gap-1.5 py-0.5">
            <div className="w-1.5 h-1.5 rounded-full bg-white/10" />
            <span className="text-[7px] text-white/25 uppercase tracking-wider">TradenceLab System</span>
          </div>
        </div>
        
        <div className="border-x border-white/10 bg-[#0a0a0a]/95 backdrop-blur-sm">
          <div className="aspect-[16/9] flex">
            <div className="w-16 lg:w-20 border-r border-white/10 bg-white/3 p-2 flex flex-col flex-shrink-0">
              <div className="flex items-center gap-1.5 mb-3">
                <Shield className="w-3 h-3 text-[#ffb000]" />
                <span className="text-[7px] text-white/40">SYS</span>
              </div>
              <div className="space-y-2 flex-1">
                <div className="w-full h-1.5 rounded bg-white/10" />
                <div className="w-3/4 h-1.5 rounded bg-white/5" />
                <div className="w-full h-1.5 rounded bg-white/5" />
              </div>
              <div className="flex items-center gap-1 mt-auto">
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                <span className="text-[6px] text-white/20">Live</span>
              </div>
            </div>

            <div className="flex-1 p-2.5 lg:p-3 flex flex-col overflow-hidden">
              {step === 'select' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full flex flex-col">
                  <div className="mb-2">
                    <p className="text-[8px] text-white/30 uppercase tracking-wider">Connect Platform</p>
                  </div>
                  <div className="flex-1 space-y-1.5">
                    {platforms.map((platform) => (
                      <button key={platform.id} onClick={() => handleConnect(platform.id)} className="w-full flex items-center gap-2 p-2 rounded border border-white/10 hover:border-[#ffb000]/30 hover:bg-white/5 transition-all group">
                        <div className="w-6 h-6 rounded bg-white/10 flex items-center justify-center overflow-hidden flex-shrink-0">
                          <img src={platform.icon} alt={platform.name} className="w-4 h-4 object-contain" onError={(e) => { (e.target as HTMLImageElement).style.display = 'none'; }} />
                        </div>
                        <div className="flex-1 text-left min-w-0">
                          <div className="flex items-center gap-1">
                            <span className="text-[9px] text-white font-medium truncate">{platform.name}</span>
                            {platform.status === 'popular' && <span className="text-[6px] px-0.5 py-0.5 bg-[#ffb000]/10 text-[#ffb000] rounded flex-shrink-0">Pop</span>}
                          </div>
                          <span className="text-[7px] text-white/20">{platform.description}</span>
                        </div>
                        <ChevronRight className="w-2.5 h-2.5 text-white/15 group-hover:text-[#ffb000] transition-colors flex-shrink-0" />
                      </button>
                    ))}
                  </div>
                </motion.div>
              )}

              {step === 'connecting' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full flex flex-col items-center justify-center">
                  <motion.div animate={{ rotate: 360 }} transition={{ duration: 2, repeat: Infinity, ease: 'linear' }} className="w-6 h-6 border-2 border-[#ffb000]/20 border-t-[#ffb000] rounded-full mb-2" />
                  <p className="text-[9px] text-white/60">Connecting...</p>
                </motion.div>
              )}

              {step === 'connected' && (
                <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="h-full flex items-center gap-3">
                  <div className="w-8 h-8 rounded-full bg-[#ffb000]/10 flex items-center justify-center flex-shrink-0">
                    <Check className="w-4 h-4 text-[#ffb000]" />
                  </div>
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] text-white font-medium">Connected</p>
                    <p className="text-[7px] text-white/30">{platforms.find(p => p.id === selectedPlatform)?.name}</p>
                  </div>
                  <div className="flex-shrink-0">
                    <div className="flex items-center gap-1">
                      <div className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                      <span className="text-[8px] text-emerald-400">Active</span>
                    </div>
                  </div>
                </motion.div>
              )}
            </div>
          </div>
        </div>

        <div className="bg-[#1a1a1a] rounded-b-lg p-1">
          <div className="flex items-center justify-between px-2">
            <span className="text-[6px] text-white/15">system.tradencelab.io</span>
            <span className="text-[6px] text-white/15">Secure</span>
          </div>
        </div>
        <div className="flex justify-center"><div className="w-12 h-1.5 bg-[#1a1a1a]" /></div>
        <div className="flex justify-center"><div className="w-20 h-1 bg-[#1a1a1a] rounded-b-lg" /></div>
      </div>
    </div>
  );
}
