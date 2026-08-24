import { useState, useEffect, useRef } from "react";
import { motion } from "framer-motion";
import { TrendingDown, Activity, Clock, Gauge, Layers, Timer, Shield, Pencil, Circle, Plus } from "lucide-react";

interface Guardrail {
  id: string;
  icon: React.ElementType;
  label: string;
  value: string;
  unit: string;
  active: boolean;
  isPairList?: boolean;
  pairs?: string[];
}

const defaultGuardrails: Guardrail[] = [
  { id: "daily-loss", icon: TrendingDown, label: "Daily Loss Limit", value: "500", unit: "USD", active: true },
  { id: "trade-freq", icon: Activity, label: "Trade Frequency", value: "5", unit: "per hour", active: true },
  { id: "cooldown", icon: Clock, label: "Loss Cooldown", value: "15", unit: "min", active: false },
  { id: "leverage", icon: Gauge, label: "Max Leverage", value: "10", unit: "x", active: true },
  { id: "pairs", icon: Layers, label: "Allowed Pairs", value: "4", unit: "pairs", active: true, isPairList: true, pairs: ["BTC/USDT", "ETH/USDT", "EUR/USD", "GBP/USD"] },
  { id: "session", icon: Timer, label: "Trading Hours", value: "09-17", unit: "EST", active: false },
];

export function TradingGuardrails() {
  const [guardrails, setGuardrails] = useState<Guardrail[]>(() => defaultGuardrails);
  const [uptimeSeconds, setUptimeSeconds] = useState(0);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState("");
  const editInputRef = useRef<HTMLInputElement>(null);
  const startTimeRef = useRef(Date.now());

  const toggleGuardrail = (id: string) => {
    setGuardrails(prev => prev.map(g => g.id === id ? { ...g, active: !g.active } : g));
  };

  useEffect(() => {
    const interval = setInterval(() => {
      setUptimeSeconds(Math.floor((Date.now() - startTimeRef.current) / 1000));
    }, 1000);
    return () => clearInterval(interval);
  }, []);

  const formatUptime = (seconds: number) => {
    const hrs = Math.floor(seconds / 3600);
    const mins = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${hrs.toString().padStart(2, '0')}:${mins.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
  };

  const startEdit = (guardrail: Guardrail) => {
    setEditingId(guardrail.id);
    setEditValue(guardrail.value);
    setTimeout(() => editInputRef.current?.focus(), 50);
  };

  const saveEdit = () => {
    if (editingId && editValue.trim()) {
      setGuardrails(prev => prev.map(g => g.id === editingId ? { ...g, value: editValue.trim() } : g));
    }
    setEditingId(null);
    setEditValue("");
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditValue("");
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") saveEdit();
    if (e.key === "Escape") cancelEdit();
  };

  return (
    <div className="w-full max-w-md mx-auto">
      <div className="border border-white/10 rounded-lg overflow-hidden bg-[#0a0a0a]/80 backdrop-blur-sm">
        <div className="px-4 py-3 border-b border-white/10 bg-white/5">
          <div className="flex items-center justify-between mb-2">
            <div className="flex items-center gap-2">
              <Shield className="w-3 h-3 text-[#ffb000]" />
              <span className="text-[10px] text-white uppercase tracking-wider font-medium">Guardrails Config</span>
            </div>
            <span className="text-[9px] text-white/20">read-only</span>
          </div>
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="flex items-center gap-1.5">
                <div className="relative">
                  <Circle className="w-2 h-2 fill-[#ffb000] text-[#ffb000]" />
                  <Circle className="w-2 h-2 fill-[#ffb000] text-[#ffb000] absolute inset-0 animate-ping" />
                </div>
                <span className="text-[10px] text-[#ffb000] uppercase tracking-wider font-medium" style={{ textShadow: '0 0 5px rgba(255, 176, 0, 0.5)' }}>Monitoring</span>
              </div>
            </div>
            <div className="flex items-center gap-1.5">
              <span className="text-[9px] text-white/30">uptime:</span>
              <span className="text-[10px] text-white/60 font-mono">{formatUptime(uptimeSeconds)}</span>
            </div>
          </div>
        </div>

        <div className="divide-y divide-white/5">
          {guardrails.map((guardrail) => {
            const Icon = guardrail.icon;
            const isEditing = editingId === guardrail.id;
            
            return (
              <motion.div key={guardrail.id} className="px-4 py-3 transition-colors hover:bg-white/5" layout>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded flex items-center justify-center border flex-shrink-0 ${guardrail.active ? 'border-white/20 bg-white/5' : 'border-white/10 bg-white/2'}`}>
                      <Icon className={`w-4 h-4 ${guardrail.active ? 'text-white' : 'text-white/30'}`} />
                    </div>
                    <div>
                      <span className={`text-xs font-medium block ${guardrail.active ? 'text-white' : 'text-white/40'}`}>{guardrail.label}</span>
                      {isEditing ? (
                        <div className="flex items-center gap-1.5 mt-1">
                          <input ref={editInputRef} type="text" value={editValue} onChange={(e) => setEditValue(e.target.value)} onKeyDown={handleKeyDown} className="w-20 px-1.5 py-0.5 text-[10px] font-mono bg-white/10 border border-white/20 rounded text-white outline-none focus:border-[#ffb000]" />
                          <button onClick={saveEdit} className="p-0.5 text-[#ffb000] hover:text-[#ffb000]/80">✓</button>
                          <button onClick={cancelEdit} className="p-0.5 text-white/40 hover:text-white/60">✕</button>
                        </div>
                      ) : guardrail.isPairList ? (
                        <div className="flex flex-wrap gap-1 mt-1">
                          {guardrail.pairs?.map((pair, i) => (
                            <span key={i} className="text-[9px] px-1.5 py-0.5 bg-white/5 rounded text-white/40 font-mono">{pair}</span>
                          ))}
                        </div>
                      ) : (
                        <span className="text-[10px] text-white/30 font-mono">{guardrail.value} {guardrail.unit}</span>
                      )}
                    </div>
                  </div>
                  
                  <div className="flex items-center gap-1.5">
                    {!isEditing && (
                      <button onClick={() => startEdit(guardrail)} className="p-1.5 rounded hover:bg-white/10 transition-colors text-white/30 hover:text-white/60" aria-label={guardrail.isPairList ? `Add to ${guardrail.label}` : `Edit ${guardrail.label}`}>
                        {guardrail.isPairList ? <Plus className="w-3 h-3" /> : <Pencil className="w-3 h-3" />}
                      </button>
                    )}
                    <button onClick={() => toggleGuardrail(guardrail.id)} className={`relative w-8 h-4 rounded-full transition-colors ${guardrail.active ? 'bg-[#ffb000]/30' : 'bg-white/10'}`}>
                      <motion.div className={`absolute top-0.5 w-3 h-3 rounded-full ${guardrail.active ? 'bg-[#ffb000]' : 'bg-white/40'}`} animate={{ left: guardrail.active ? 16 : 2 }} transition={{ type: "spring", stiffness: 500, damping: 30 }} />
                    </button>
                  </div>
                </div>
              </motion.div>
            );
          })}
        </div>

        <div className="px-4 py-3 border-t border-white/5">
          <button className="w-full flex items-center justify-center gap-2 py-2 rounded border border-dashed border-[#ffb000]/20 hover:border-[#ffb000]/40 hover:bg-[#ffb000]/5 transition-all group">
            <Plus className="w-3 h-3 text-[#ffb000]" />
            <span className="text-[10px] text-[#ffb000] uppercase tracking-wider" style={{ textShadow: '0 0 5px rgba(255, 176, 0, 0.3)' }}>Add Rule</span>
          </button>
        </div>

        <div className="px-4 py-2 border-t border-white/10 bg-white/3">
          <div className="flex items-center justify-between">
            <span className="text-[9px] text-white/30 uppercase tracking-wider">{guardrails.filter(g => g.active).length} of {guardrails.length} active</span>
            <span className="text-[9px] text-white/20">API connected</span>
          </div>
        </div>
      </div>
    </div>
  );
}
