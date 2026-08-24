import { HeroHeader } from "./HeroHeader";
import { HeroSubtitle } from "./components/HeroSubtitle";
import { HeroCTA } from "./components/HeroCTA";
import { HeroScrollIndicator } from "./components/HeroScrollIndicator";

export function HeroSection() {
  return (
    <section 
      className="relative h-screen w-full bg-[var(--lp-bg-primary)] flex flex-col selection:bg-[var(--lp-accent)] selection:text-[var(--lp-bg-primary)] overflow-hidden"
      aria-label="Hero section"
    >
      {/* Video Background */}
      <div className="absolute inset-0 w-full h-full overflow-hidden" aria-hidden="true">
        <div className="absolute inset-0 bg-black/50 z-10" />
        <video
          className="absolute inset-0 min-w-full min-h-full object-cover w-auto h-auto"
          autoPlay loop muted playsInline
        >
          <source src="https://videos.pexels.com/video-files/8128311/8128311-uhd_2560_1440_25fps.mp4" type="video/mp4" />
        </video>
      </div>

      {/* Content Layer */}
      <div className="relative z-10 w-full h-full flex flex-col justify-end items-start p-8 md:p-14 lg:p-20 pb-24 md:pb-14 lg:pb-16">
        <div className="flex flex-col items-start w-full max-w-4xl">
          <HeroHeader />
          <div className="mt-5 md:mt-6">
            <HeroSubtitle />
          </div>
          <div className="mt-8 flex justify-center md:justify-start w-full">
            <HeroCTA />
          </div>
        </div>
      </div>

      {/* Scroll indicator — centered horizontally at bottom */}
      <div className="absolute inset-x-0 bottom-5 md:bottom-6 flex justify-center z-10 pointer-events-none">
        <HeroScrollIndicator />
      </div>
    </section>
  );
}
