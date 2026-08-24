import { motion } from 'framer-motion';
import { 
  Clock, AlertTriangle, CheckCircle, XCircle, 
  Calendar, TrendingUp, RefreshCw
} from 'lucide-react';

const insights = [
  { icon: AlertTriangle, type: 'warning', title: 'Overtrade pattern', text: 'You tend to overtrade after 10pm EST', detail: '73% of your losses occur between 10pm-12am' },
  { icon: CheckCircle, type: 'positive', title: 'Best window', text: 'Your best trading window is 9am-11am', detail: 'Win rate: 72% during this window' },
  { icon: Calendar, type: 'info', title: 'Weekly pattern', text: 'Losses spike on Mondays', detail: 'Consider reducing Monday position sizes' },
  { icon: TrendingUp, type: 'positive', title: 'Improvement', text: 'Rule adherence up 23% this week', detail: '3-day streak without violations' },
];

const weekData = [
  { day: 'Mon', date: 12, pnl: -120, violations: 2 },
  { day: 'Tue', date: 13, pnl: 85, violations: 0 },
  { day: 'Wed', date: 14, pnl: 210, violations: 0 },
  { day: 'Thu', date: 15, pnl: -45, violations: 1 },
  { day: 'Fri', date: 16, pnl: 340, violations: 0 },
  { day: 'Sat', date: 17, pnl: 125, violations: 0 },
  { day: 'Sun', date: 18, pnl: -30, violations: 0 },
];

const rules = [
  { name: 'Daily Loss Limit', active: true, violated: false },
  { name: 'Trade Frequency', active: true, violated: true },
  { name: 'Loss Cooldown', active: false, violated: false },
  { name: 'Max Leverage', active: true, violated: false },
  { name: 'Allowed Pairs', active: true, violated: true },
  { name: 'Trading Hours', active: true, violated: false },
];

export function PatternAnalysis() {
  const violatedCount = rules.filter(r => r.violated).length;

  return (
    <div className="space-y-4">
      {/* Daily Reset Indicator */}
      <div className="flex items-center justify-between pb-3 border-b border-white/10">
        <div className="flex items-center gap-2">
          <RefreshCw className="w-3.5 h-3.5 text-white/30" />
          <span className="text-[9px] text-white/40">Daily Reset:</span>
          <span className="text-[10px] text-white/60 font-mono">00:00 UTC</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className="w-3 h-3 text-[#ffb000]/60" />
          <span className="text-[9px] text-[#ffb000]/70">4h 23m</span>
        </div>
      </div>

      {/* Insights */}
      <div>
        <p className="text-[9px] text-white/30 uppercase tracking-wider mb-2.5 font-medium">Insights</p>
        <div className="grid grid-cols-2 gap-2">
          {insights.map((insight, i) => {
            const Icon = insight.icon;
            return (
              <motion.div key={i} initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.1 }}
                className={`p-2.5 rounded border ${insight.type === 'warning' ? 'border-[#ffb000]/30 bg-[#ffb000]/5' : insight.type === 'positive' ? 'border-emerald-500/20 bg-emerald-500/5' : 'border-white/10 bg-white/3'}`}>
                <div className="flex items-center gap-2 mb-1.5">
                  <Icon className={`w-3.5 h-3.5 ${insight.type === 'warning' ? 'text-[#ffb000]' : insight.type === 'positive' ? 'text-emerald-400' : 'text-white/50'}`} />
                  <span className="text-[8px] text-white/50 uppercase tracking-wider">{insight.title}</span>
                </div>
                <p className="text-[10px] text-white/80 leading-tight mb-1">{insight.text}</p>
                <p className="text-[8px] text-white/35">{insight.detail}</p>
              </motion.div>
            );
          })}
        </div>
      </div>

      {/* Weekly Calendar */}
      <div>
        <p className="text-[9px] text-white/30 uppercase tracking-wider mb-2.5 font-medium">This Week</p>
        <div className="grid grid-cols-7 gap-1.5">
          {weekData.map((day, i) => (
            <div key={i} className="text-center">
              <span className="text-[8px] text-white/25 block mb-1.5">{day.day}</span>
              <div className={`p-1.5 rounded-lg border ${day.pnl >= 0 ? 'border-emerald-500/20' : 'border-red-500/20'} ${day.violations > 0 ? 'border-[#ffb000]/30 bg-[#ffb000]/5' : 'bg-white/3'}`}>
                <span className="text-[9px] text-white/70 block font-medium">{day.date}</span>
                <span className={`text-[8px] font-mono block mt-0.5 ${day.pnl >= 0 ? 'text-emerald-400' : 'text-red-400'}`}>{day.pnl >= 0 ? '+' : ''}{day.pnl}</span>
                {day.violations > 0 && <span className="text-[7px] text-[#ffb000] block mt-0.5 font-medium">{day.violations}x</span>}
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Weekly Summary */}
      <div className="p-3 rounded-lg border border-white/10 bg-white/3">
        <p className="text-[9px] text-white/30 uppercase tracking-wider mb-2.5 font-medium">Weekly Summary</p>
        <div className="space-y-2">
          <div className="flex items-center justify-between"><span className="text-[9px] text-white/50">Net P&L</span><span className="text-[11px] text-emerald-400 font-mono font-medium">+$565</span></div>
          <div className="flex items-center justify-between"><span className="text-[9px] text-white/50">Total Trades</span><span className="text-[11px] text-white font-mono">42</span></div>
          <div className="flex items-center justify-between"><span className="text-[9px] text-white/50">Violations</span><span className="text-[11px] text-[#ffb000] font-mono">3</span></div>
          <div className="h-px bg-white/5 my-1" />
          <div className="flex items-center justify-between"><span className="text-[9px] text-white/50">Win Rate</span><span className="text-[11px] text-emerald-400 font-mono font-medium">64%</span></div>
        </div>
      </div>

      {/* Rules Status */}
      <div className="p-3 rounded-lg border border-white/10 bg-white/3">
        <div className="flex items-center justify-between mb-2.5">
          <span className="text-[9px] text-white/30 uppercase tracking-wider font-medium">Rules</span>
          <span className="text-[8px] text-white/20">{violatedCount} violated</span>
        </div>
        <div className="space-y-2">
          {rules.map((rule, i) => (
            <div key={i} className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                {rule.violated ? <XCircle className="w-3 h-3 text-[#ffb000]" /> : rule.active ? <CheckCircle className="w-3 h-3 text-emerald-400/60" /> : <div className="w-3 h-3 rounded-full border border-white/15" />}
                <span className={`text-[9px] ${rule.active ? 'text-white/60' : 'text-white/25'}`}>{rule.name}</span>
              </div>
              <div className={`w-6 h-3 rounded-full ${rule.active ? 'bg-[#ffb000]/20' : 'bg-white/5'}`}>
                <div className={`w-2.5 h-2.5 rounded-full mt-0.25 ${rule.active ? 'bg-[#ffb000] ml-3' : 'bg-white/20 ml-0.5'}`} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
