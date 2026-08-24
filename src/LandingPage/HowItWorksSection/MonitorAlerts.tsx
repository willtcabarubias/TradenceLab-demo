import { useState } from 'react';
import { motion } from 'framer-motion';
import { Mail, MessageSquare, Smartphone, Send, ChevronRight } from 'lucide-react';

interface NotificationChannel {
  id: string;
  icon: React.ElementType;
  label: string;
  enabled: boolean;
}

export function MonitorAlerts() {
  const [channels, setChannels] = useState<NotificationChannel[]>([
    { id: 'email', icon: Mail, label: 'Email', enabled: true },
    { id: 'pwa', icon: Smartphone, label: 'Push (PWA)', enabled: false },
    { id: 'telegram', icon: MessageSquare, label: 'Telegram', enabled: true },
  ]);
  
  const [ruleInput, setRuleInput] = useState('');
  const [rules, setRules] = useState([
    'Stop after 3 consecutive losses',
    'Alert if leverage > 5x',
  ]);

  const toggleChannel = (id: string) => {
    setChannels(prev => prev.map(ch => ch.id === id ? { ...ch, enabled: !ch.enabled } : ch));
  };

  const addRule = () => {
    if (ruleInput.trim()) {
      setRules(prev => [...prev, ruleInput.trim()]);
      setRuleInput('');
    }
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="bg-[#1a1a1a] rounded-t-lg p-1">
        <div className="flex items-center justify-center gap-1.5 py-0.5">
          <div className="w-1.5 h-1.5 rounded-full bg-white/10" />
          <span className="text-[7px] text-white/25 uppercase tracking-wider">TradenceLab Alerts</span>
        </div>
      </div>
      
      <div className="border-x border-white/10 bg-[#0a0a0a]/95 backdrop-blur-sm">
        <div className="p-3 lg:p-4">
          <div className="mb-3">
            <p className="text-[8px] text-white/30 uppercase tracking-wider mb-2">Notification Channels</p>
            <div className="flex gap-1.5">
              {channels.map((channel) => {
                const Icon = channel.icon;
                return (
                  <button key={channel.id} onClick={() => toggleChannel(channel.id)} className={`flex-1 flex flex-col items-center gap-1 p-1.5 rounded border transition-all ${channel.enabled ? 'border-[#ffb000]/30 bg-[#ffb000]/5' : 'border-white/10 bg-white/2'}`}>
                    <Icon className={`w-3 h-3 ${channel.enabled ? 'text-[#ffb000]' : 'text-white/30'}`} />
                    <span className={`text-[6px] uppercase tracking-wider ${channel.enabled ? 'text-[#ffb000]' : 'text-white/30'}`}>{channel.label}</span>
                    <div className={`w-6 h-3 rounded-full relative transition-colors ${channel.enabled ? 'bg-[#ffb000]/30' : 'bg-white/10'}`}>
                      <motion.div className={`absolute top-0.5 w-2 h-2 rounded-full ${channel.enabled ? 'bg-[#ffb000]' : 'bg-white/40'}`} animate={{ left: channel.enabled ? 12 : 2 }} transition={{ type: 'spring', stiffness: 500, damping: 30 }} />
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex-1 flex flex-col min-h-0">
            <p className="text-[7px] text-white/25 uppercase tracking-wider mb-1.5">Custom Rules</p>
            <div className="flex-1 space-y-1 mb-2 overflow-hidden">
              {rules.slice(-3).map((rule, i) => (
                <div key={i} className="flex items-center gap-1.5 p-1 rounded bg-white/3 border border-white/5">
                  <ChevronRight className="w-2 h-2 text-[#ffb000] flex-shrink-0" />
                  <span className="text-[7px] text-white/50 truncate">{rule}</span>
                </div>
              ))}
            </div>
            <div className="flex gap-1">
              <input type="text" value={ruleInput} onChange={(e) => setRuleInput(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addRule()} placeholder="Add rule..." className="flex-1 px-1.5 py-1 text-[7px] bg-white/5 border border-white/10 rounded text-white placeholder:text-white/15 outline-none focus:border-[#ffb000]/30" />
              <button onClick={addRule} className="p-1 rounded bg-[#ffb000]/10 hover:bg-[#ffb000]/20 transition-colors">
                <Send className="w-2.5 h-2.5 text-[#ffb000]" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-[#1a1a1a] rounded-b-lg p-1">
        <div className="flex items-center justify-between px-2">
          <span className="text-[6px] text-white/15">alerts.tradencelab.io</span>
          <span className="text-[6px] text-white/15">Active</span>
        </div>
      </div>
    </div>
  );
}
