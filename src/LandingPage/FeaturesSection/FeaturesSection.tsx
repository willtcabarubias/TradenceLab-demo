import { GuardrailsShowcase } from '../shared/components/GuardrailsShowcase';
import { DotGrid } from '../shared/components/DotGrid';

export function FeaturesSection() {
  return (
    <section id="features" className="relative">
      {/* Guardrails Section */}
      <div className="relative py-16 sm:py-24 lg:py-32">
        <DotGrid opacity={0.15} />
        <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {/* Header */}
          <div className="text-center mb-12">
            <span
              className="font-space text-xs text-[var(--lp-accent)] uppercase tracking-widest block mb-3"
              style={{ textShadow: '0 0 5px rgba(255, 176, 0, 0.5)' }}
            >
              [FEATURES]
            </span>
            <h2 className="font-space text-2xl sm:text-3xl md:text-4xl font-semibold uppercase text-[var(--lp-text-primary)] mb-4">
              Guardrail Features
            </h2>
            <p className="font-space text-sm sm:text-base text-[var(--lp-text-muted)] leading-relaxed max-w-xl mx-auto">
              Set your trading rules. Tell TradenceLab when to stop you—before you break your own rules.
            </p>
          </div>

          {/* Guardrails Grid */}
          <GuardrailsShowcase />
        </div>
      </div>
    </section>
  );
}
