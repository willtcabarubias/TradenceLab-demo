import React from "react";
import { cn } from "@/lib/utils";

const cardContents = [
  {
    title: "Emotional Trading",
    description:
      "Fear and greed drive decisions. Revenge trades after losses, FOMO entries during pumps, panic sells at bottoms—emotions are the #1 account killer.",
  },
  {
    title: "Broken Discipline",
    description:
      "You set rules, then break them. 'Just one more trade' becomes a blown account. Without enforcement, discipline is just a good intention.",
  },
  {
    title: "No Guardrails",
    description:
      "Trading platforms give you leverage, speed, and access—but zero protection. There's no circuit breaker when you're spiraling. No cooldown after 5 consecutive losses. No alarm when you triple your position size at 2am. The tools that should protect you don't exist.",
  },
  {
    title: "Overtrading",
    description:
      "More trades ≠ more profits. Chasing every candle, entering without confirmation, scaling into losers—volume kills edge.",
  },
  {
    title: "No Accountability",
    description:
      "Trading alone means no one sees your worst decisions. No feedback loop. No pattern detection. Just you and your equity curve.",
  },
];

const PlusCard: React.FC<{
  className?: string;
  title: string;
  description: string;
}> = ({ className = "", title, description }) => {
  return (
    <div
      className={cn(
        "relative border border-dashed border-white/10 rounded-lg p-6 bg-[var(--color-bg-primary)] min-h-[200px]",
        "flex flex-col justify-between group hover:border-[var(--color-accent)]/20 transition-colors",
        className
      )}
    >
      <CornerPlusIcons />
      {/* Content */}
      <div className="relative z-10 space-y-2">
        <h3 className="text-xl font-bold text-[var(--color-text-primary)]">
          {title}
        </h3>
        <p className="text-[var(--color-text-muted)] text-sm leading-relaxed">{description}</p>
      </div>
    </div>
  );
};

const CornerPlusIcons = () => (
  <>
    <PlusIcon className="absolute -top-3 -left-3" />
    <PlusIcon className="absolute -top-3 -right-3" />
    <PlusIcon className="absolute -bottom-3 -left-3" />
    <PlusIcon className="absolute -bottom-3 -right-3" />
  </>
);

const PlusIcon = ({ className }: { className?: string }) => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    fill="none"
    viewBox="0 0 24 24"
    width={24}
    height={24}
    strokeWidth="1"
    stroke="currentColor"
    className={`text-white/20 size-6 ${className}`}
  >
    <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v12m6-6H6" />
  </svg>
);

export function ProblemSection() {
  return (
    <section className="relative bg-[var(--color-bg-primary)]">
      <div className="mx-auto max-w-6xl py-12 px-4">
        {/* Responsive Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 auto-rows-auto gap-4">
          <PlusCard {...cardContents[0]} className="lg:col-span-3 lg:row-span-2" />
          <PlusCard {...cardContents[1]} className="lg:col-span-2 lg:row-span-2" />
          <PlusCard {...cardContents[2]} className="lg:col-span-4 lg:row-span-1" />
          <PlusCard {...cardContents[3]} className="lg:col-span-2 lg:row-span-1" />
          <PlusCard {...cardContents[4]} className="lg:col-span-2 lg:row-span-1" />
        </div>

        {/* Section Footer Heading */}
        <div className="max-w-2xl ml-auto text-right px-4 mt-6 lg:-mt-20">
          <span 
            className="font-space text-xs text-[var(--color-accent)] uppercase tracking-widest block mb-3"
            style={{ textShadow: '0 0 5px rgba(255, 176, 0, 0.5)' }}
          >
            [THE PROBLEM]
          </span>
          <h2 className="text-3xl md:text-5xl font-bold text-[var(--color-text-primary)] mb-4">
            Without guardrails, discipline is just a wish.
          </h2>
          <p className="text-[var(--color-text-muted)] text-sm leading-relaxed">
            Most traders fail not because of bad strategy—but because they can't follow their own rules. That's the point of the system.
          </p>
        </div>
      </div>
    </section>
  );
}
