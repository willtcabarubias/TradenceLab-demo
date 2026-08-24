import { LogoCloud } from "./LogoCloud";

export function LogoCloudSection() {
  return (
    <section className="relative py-12 sm:py-16 overflow-hidden" aria-label="Powered by">
      <div className="max-w-4xl mx-auto px-4 sm:px-6">
        <p className="text-center text-[9px] text-[var(--color-text-muted)] mb-6 uppercase tracking-widest">
          // Powered by the best
        </p>
        <LogoCloud />
      </div>
    </section>
  );
}
