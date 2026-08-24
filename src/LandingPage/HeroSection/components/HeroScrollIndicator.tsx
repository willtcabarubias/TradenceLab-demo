import { ChevronDown } from 'lucide-react';

export function HeroScrollIndicator() {
  return (
    <div className="flex flex-col items-center text-[var(--lp-text-muted)]">
      <span className="text-[9px] tracking-widest uppercase mb-1">Scroll</span>
      <ChevronDown className="h-3.5 w-3.5 animate-arrow-bounce" />
    </div>
  );
}
