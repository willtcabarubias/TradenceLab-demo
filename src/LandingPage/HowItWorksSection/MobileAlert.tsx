import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Shield, ChevronLeft, Bell, Clock, AlertTriangle, X, Coffee } from 'lucide-react';

interface Alert {
  id: number;
  type: 'warning' | 'info';
  title: string;
  message: string;
  time: string;
  icon: React.ElementType;
}

const alerts: Alert[] = [
  { id: 1, type: 'warning', title: 'Slow down, trader', message: "Hey bud, you've lost 2 times under 5 minutes. You mind taking a walk?", time: 'Just now', icon: AlertTriangle },
  { id: 2, type: 'info', title: 'Cooldown active', message: "15 min break enforced. Grab a coffee ☕", time: '2 min ago', icon: Coffee },
];

export function MobileAlert() {
  const [dismissed, setDismissed] = useState<number[]>([]);
  const visibleAlerts = alerts.filter(a => !dismissed.includes(a.id));

  return (
    <div className="w-full max-w-[200px] mx-auto">
      <div className="relative">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-16 h-4 bg-[#1a1a1a] rounded-b-xl z-10" />
        <div className="bg-[#1a1a1a] rounded-[2rem] p-1.5 shadow-2xl">
          <div className="bg-[#0a0a0a] rounded-[1.5rem] overflow-hidden border border-white/5">
            <div className="flex items-center justify-between px-4 pt-6 pb-2">
              <span className="text-[8px] text-white/30">9:41</span>
              <div className="flex items-center gap-1">
                <Bell className="w-2.5 h-2.5 text-[#ffb000]" />
              </div>
            </div>

            <div className="px-3 pb-4 min-h-[320px] flex flex-col">
              <div className="flex items-center gap-2 mb-3">
                <ChevronLeft className="w-3 h-3 text-white/30" />
                <div className="flex items-center gap-1.5">
                  <Shield className="w-3 h-3 text-[#ffb000]" />
                  <span className="text-[9px] text-white font-medium">Alerts</span>
                </div>
                <div className="ml-auto flex items-center gap-1">
                  <div className="w-1.5 h-1.5 rounded-full bg-[#ffb000] animate-pulse" />
                  <span className="text-[7px] text-[#ffb000]">Live</span>
                </div>
              </div>

              <div className="flex-1 space-y-2">
                <AnimatePresence>
                  {visibleAlerts.map((alert) => {
                    const Icon = alert.icon;
                    return (
                      <motion.div key={alert.id} initial={{ opacity: 0, x: -20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: 20 }} className={`p-2.5 rounded-lg border ${alert.type === 'warning' ? 'border-[#ffb000]/20 bg-[#ffb000]/5' : 'border-white/10 bg-white/5'}`}>
                        <div className="flex items-start gap-2">
                          <div className={`w-6 h-6 rounded-full flex items-center justify-center flex-shrink-0 ${alert.type === 'warning' ? 'bg-[#ffb000]/10' : 'bg-white/10'}`}>
                            <Icon className={`w-3 h-3 ${alert.type === 'warning' ? 'text-[#ffb000]' : 'text-white/50'}`} />
                          </div>
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center justify-between mb-0.5">
                              <span className={`text-[9px] font-medium ${alert.type === 'warning' ? 'text-[#ffb000]' : 'text-white'}`}>{alert.title}</span>
                              <button onClick={() => setDismissed(prev => [...prev, alert.id])} className="text-white/20 hover:text-white/40"><X className="w-2.5 h-2.5" /></button>
                            </div>
                            <p className="text-[8px] text-white/50 leading-relaxed">{alert.message}</p>
                            <div className="flex items-center gap-1 mt-1.5">
                              <Clock className="w-2 h-2 text-white/20" />
                              <span className="text-[6px] text-white/20">{alert.time}</span>
                            </div>
                          </div>
                        </div>
                        {alert.type === 'warning' && (
                          <div className="flex gap-1.5 mt-2 ml-8">
                            <button className="flex-1 py-1 rounded text-[7px] bg-[#ffb000]/10 text-[#ffb000] hover:bg-[#ffb000]/20 transition-colors">I'm good</button>
                            <button className="flex-1 py-1 rounded text-[7px] bg-white/5 text-white/40 hover:bg-white/10 transition-colors">Take break</button>
                          </div>
                        )}
                      </motion.div>
                    );
                  })}
                </AnimatePresence>
                {visibleAlerts.length === 0 && (
                  <div className="flex flex-col items-center justify-center py-8">
                    <Bell className="w-6 h-6 text-white/10 mb-2" />
                    <p className="text-[8px] text-white/20">No new alerts</p>
                  </div>
                )}
              </div>

              <div className="mt-3 p-2 rounded-lg border border-white/10 bg-white/3">
                <div className="flex items-center justify-between">
                  <span className="text-[7px] text-white/30">Today's violations</span>
                  <span className="text-[9px] text-[#ffb000] font-mono">3</span>
                </div>
              </div>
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
