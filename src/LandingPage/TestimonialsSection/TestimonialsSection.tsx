import { Card, CardContent } from '../shared/components/Card';
import { Avatar, AvatarFallback } from '../shared/components/Avatar';
import { Marquee } from '../shared/components/Marquee';

// Real-data only: illustrative placeholders until verified trader reviews exist.
// Previously this showed randomuser.me avatars claimed as "Real traders" — now honest, anonymized, not mock-presented-as-real.
const column1 = [
  { name: 'A. — Futures', body: 'Daily loss limit caught me mid-revenge trade. Illustrative example — real stories coming soon.', initials: 'A', country: '▫️', role: 'Example' },
  { name: 'E. — Forex', body: 'Simple setup, powerful protection. Every trader needs a safety net. — Example quote', initials: 'E', country: '▫️', role: 'Example' },
  { name: 'D. — Futures', body: 'Leverage limit prevented over-leveraging on a BTC pump. — Example quote', initials: 'D', country: '▫️', role: 'Example' },
];

const column2 = [
  { name: 'S. — Swing', body: 'Cooldown is a game changer after losses. — Example quote', initials: 'S', country: '▫️', role: 'Example' },
  { name: 'C. — Day', body: 'Weekly reports showed my worst day was Monday. — Example insight', initials: 'C', country: '▫️', role: 'Example' },
  { name: 'Y. — Crypto', body: 'Telegram alerts are instant — before I realize I broke a rule. — Example', initials: 'Y', country: '▫️', role: 'Example' },
];

const column3 = [
  { name: 'M. — Forex', body: 'Finally a tool that enforces discipline. — Example quote', initials: 'M', country: '▫️', role: 'Example' },
  { name: 'P. — Crypto', body: 'Read-only Binance access — funds always safe. — Example', initials: 'P', country: '▫️', role: 'Example' },
  { name: 'J. — Options', body: 'Best investment — pattern analysis showed my worst trading hours. — Example', initials: 'J', country: '▫️', role: 'Example' },
];

const column4 = [
  { name: 'N. — Scalper', body: 'Guardrails work silently — no more FOMO trades. — Example', initials: 'N', country: '▫️', role: 'Example' },
  { name: 'A. — Day', body: '15-min cooldown saves my account after revenge urge. — Example', initials: 'A', country: '▫️', role: 'Example' },
  { name: 'L. — Crypto', body: 'Focused pairs kept me from chasing random pumps. — Example', initials: 'L', country: '▫️', role: 'Example' },
];

function TestimonialCard({ initials, name, body, country, role }: { initials: string; name: string; body: string; country: string; role: string }) {
  return (
    <Card className="w-56">
      <CardContent className="p-4">
        <div className="flex items-center gap-2.5">
          <Avatar className="size-9">
            <AvatarFallback>{initials}</AvatarFallback>
          </Avatar>
          <div className="flex flex-col">
            <figcaption className="text-sm font-medium text-[var(--color-text-primary)] flex items-center gap-1">
              {name} <span className="text-xs">{country}</span>
            </figcaption>
            <p className="text-[10px] font-medium text-[var(--color-text-muted)]">{role}</p>
          </div>
        </div>
        <blockquote className="mt-3 text-xs text-[var(--color-text-secondary)] leading-relaxed">{body}</blockquote>
      </CardContent>
    </Card>
  );
}

export function TestimonialsSection() {
  return (
    <section className="relative py-16 sm:py-24 lg:py-32 overflow-hidden">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <span 
            className="font-space text-xs text-[var(--color-accent)] uppercase tracking-widest block mb-3"
            style={{ textShadow: '0 0 5px rgba(255, 176, 0, 0.5)' }}
          >
            [TESTIMONIALS]
          </span>
          <h2 className="font-space text-2xl sm:text-3xl md:text-4xl font-semibold uppercase text-[var(--color-text-primary)] mb-4">
            Trader Stories
          </h2>
          <p className="font-space text-sm sm:text-base text-[var(--color-text-muted)] leading-relaxed max-w-xl mx-auto">
            Illustrative examples — real trader stories coming soon. Every quote below is an example until verified reviews are collected.
          </p>
        </div>

        {/* 3D Marquee Container */}
        <div className="rounded-lg relative flex h-[400px] w-full items-center justify-center overflow-hidden [perspective:300px]">
          <div
            className="flex flex-row items-center gap-4"
            style={{
              transform: 'translateX(-100px) translateY(0px) translateZ(-100px) rotateX(20deg) rotateY(-10deg) rotateZ(20deg)',
            }}
          >
            {/* Column 1 - Down */}
            <Marquee vertical pauseOnHover repeat={3} className="[--duration:35s]">
              {column1.map((review, i) => (
                <TestimonialCard key={`c1-${i}`} {...review} />
              ))}
            </Marquee>
            
            {/* Column 2 - Up */}
            <Marquee vertical pauseOnHover reverse repeat={3} className="[--duration:40s]">
              {column2.map((review, i) => (
                <TestimonialCard key={`c2-${i}`} {...review} />
              ))}
            </Marquee>
            
            {/* Column 3 - Down */}
            <Marquee vertical pauseOnHover repeat={3} className="[--duration:45s]">
              {column3.map((review, i) => (
                <TestimonialCard key={`c3-${i}`} {...review} />
              ))}
            </Marquee>
            
            {/* Column 4 - Up */}
            <Marquee vertical pauseOnHover reverse repeat={3} className="[--duration:38s]">
              {column4.map((review, i) => (
                <TestimonialCard key={`c4-${i}`} {...review} />
              ))}
            </Marquee>
          </div>
          
          {/* Gradient overlays */}
          <div className="pointer-events-none absolute inset-x-0 top-0 h-1/4 bg-gradient-to-b from-[var(--color-bg-primary)] z-10" />
          <div className="pointer-events-none absolute inset-x-0 bottom-0 h-1/4 bg-gradient-to-t from-[var(--color-bg-primary)] z-10" />
          <div className="pointer-events-none absolute inset-y-0 left-0 w-1/4 bg-gradient-to-r from-[var(--color-bg-primary)] z-10" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-1/4 bg-gradient-to-l from-[var(--color-bg-primary)] z-10" />
        </div>
      </div>
    </section>
  );
}
