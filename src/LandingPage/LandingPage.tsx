import { Navigation } from './Navigation/Navigation';
import { HeroSection } from './HeroSection/HeroSection';
import { LogoCloudSection } from './LogoCloudSection/LogoCloudSection';
import { MarkDouglasQuote } from './MarkDouglasQuote/MarkDouglasQuote';
import { ProblemSection } from './ProblemSection/ProblemSection';
import { HowItWorksSection } from './HowItWorksSection/HowItWorksSection';
import { FeaturesSection } from './FeaturesSection/FeaturesSection';
import { TestimonialsSection } from './TestimonialsSection/TestimonialsSection';
import { FAQSection } from './FAQSection/FAQSection';
import { CinematicFooter } from './FooterSection/CinematicFooter';
import { SectionSeparator } from './shared/components';
import './styles/design-tokens.css';
import './styles/animations.css';

export default function LandingPage() {
  return (
    <div className="min-h-screen bg-[var(--lp-bg-primary)] text-[var(--lp-text-primary)]">
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-[9999] focus:px-4 focus:py-2 focus:bg-[var(--lp-accent)] focus:text-[var(--lp-bg-primary)] focus:rounded-lg focus:text-sm focus:font-bold"
      >
        Skip to main content
      </a>
      <Navigation />
      <main id="main-content">
        <HeroSection />
        <SectionSeparator />
        <LogoCloudSection />
        <MarkDouglasQuote />
        <SectionSeparator />
        <ProblemSection />
        <SectionSeparator />
        <HowItWorksSection />
        <SectionSeparator />
        <FeaturesSection />
        <SectionSeparator />
        <TestimonialsSection />
        <SectionSeparator />
        <FAQSection />
        <SectionSeparator />
      </main>
      <CinematicFooter />
    </div>
  );
}
