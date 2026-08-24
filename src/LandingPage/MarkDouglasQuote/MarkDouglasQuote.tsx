import { DotGrid } from '../shared/components';

export function MarkDouglasQuote() {
  return (
    <section className="relative py-16 sm:py-24 overflow-hidden" aria-label="Quote">
      {/* Dot grid - visible at bottom, fades to top */}
      <DotGrid maskDirection="top" />
      
      <div className="relative z-[var(--z-content)] mx-auto max-w-5xl px-[var(--container-padding)]">
        <article className="flex flex-col items-center text-center">
          {/* Quote */}
          <blockquote className="mb-8">
            <p
              className="font-body font-medium leading-snug text-[var(--color-text-primary)] italic"
              style={{
                textShadow: '0 0 15px rgba(255, 255, 255, 0.2)',
                fontSize: 'clamp(1.1rem, 2.5vw, 2rem)'
              }}
            >
              <span className="block" style={{ whiteSpace: 'nowrap' }}>
                &quot;The consistency you seek is in your mind,
              </span>
              <span className="block">
                not in the markets.&quot;
              </span>
            </p>
          </blockquote>
          
          {/* Attribution */}
          <footer className="flex items-center gap-3 sm:gap-4">
            <figure className="w-12 h-12 sm:w-14 sm:h-14 md:w-16 md:h-16 rounded-full overflow-hidden border-2 border-[var(--color-border-strong)]">
              <img
                src="/559.jpg"
                alt="Mark Douglas - Trading Psychologist"
                className="w-full h-full object-cover grayscale"
              />
            </figure>
            
            <div className="text-left">
              <cite className="font-body text-sm sm:text-base text-[var(--color-text-primary)] not-italic">
                Mark Douglas
              </cite>
              <p 
                className="font-body text-[10px] sm:text-xs text-[var(--color-accent)]" 
                style={{textShadow: '0 0 5px var(--color-accent-glow)'}}
              >
                Trading Psychologist
              </p>
            </div>
          </footer>
        </article>
      </div>
    </section>
  );
}
