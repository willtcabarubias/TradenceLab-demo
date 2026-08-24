import { useRef } from 'react';
import { motion } from 'framer-motion';
import { TradingGuardrails } from './TradingGuardrails';
import { SystemDashboard } from './SystemDashboard';
import { MobileConfirmation } from './MobileConfirmation';
import { MonitorAlerts } from './MonitorAlerts';
import { MobileAlert } from './MobileAlert';
import { Lock, Bell } from 'lucide-react';
import { DotGrid, LineGrid, SectionSeparator } from '../shared/components';
import CpuArchitecture from '../shared/components/CpuArchitecture';

const slides = [
  {
    id: 'intro',
    tag: '[SYSTEM]',
    title: 'How TradenceLab works',
    description: 'Define your limits. TradenceLab monitors, detects, and alerts in milliseconds the moment you attempt a trade that goes against your rules.',
    bgType: 'line' as const,
    bgColor: '#111111',
  },
  {
    id: 'setup',
    tag: 'PHASE 01',
    title: 'Configure risk parameters',
    description: 'Set what the system watches for you. Daily loss limits, max leverage, trade frequency, cooldown periods, allowed instruments, trading hours. Tell the system when to stop you—before you break your own rules.',
    bgType: 'dot' as const,
    bgColor: '#0a0a0a',
  },
  {
    id: 'connect',
    tag: 'PHASE 02',
    title: 'Connect via read-only API',
    description: 'A read-only API key from your trading platform grants TradenceLab permission to observe and listen. This allows the system to monitor your behavior and keep you aligned with your configured parameters.',
    bgType: 'line' as const,
    bgColor: '#111111',
  },
  {
    id: 'monitor',
    tag: 'PHASE 03',
    title: 'Behavioral monitoring',
    description: 'System compares live trading activity against configured parameters. Violations trigger multi-channel alerts: desktop, mobile push, email, Telegram.',
    bgType: 'dot' as const,
    bgColor: '#0a0a0a',
  },
];

export function HowItWorksSection() {
  const sectionRef = useRef<HTMLElement>(null);

  return (
    <section 
      id="how-it-works" 
      ref={sectionRef}
      className="relative"
    >
      {/* Slides */}
      {slides.map((slide, index) => (
        <div key={`slide-wrapper-${slide.id}`}>
          {/* Separator between slides (not before first) */}
          {index > 0 && (
            <SectionSeparator 
              bgColor={slide.bgColor} 
              stripeOpacity={0.08} 
            />
          )}
          
          <div
            data-slide-index={index}
            className={`${
              slide.id === 'setup'
                ? 'min-h-[150vh] sm:min-h-[120vh] lg:min-h-screen'
                : slide.id === 'intro'
                  ? 'min-h-[110vh] sm:min-h-[100vh] lg:min-h-screen'
                  : 'min-h-screen'
            } flex items-center justify-center relative snap-center`}
            style={{ 
              backgroundColor: slide.bgColor,
              scrollSnapAlign: 'center'
            }}
          >
            {/* Background Pattern */}
            {slide.bgType === 'dot' ? (
              <DotGrid />
            ) : (
              <LineGrid />
            )}

            {/* Content */}
            <div className="relative z-10 w-full max-w-6xl mx-auto px-6">
              {slide.id === 'intro' ? (
                <div className="flex flex-col lg:flex-row items-center gap-8 lg:gap-16 py-12 sm:py-16 lg:py-24">
                  <div className="flex-1 text-left max-w-xl">
                    <span 
                      className="font-space text-xs text-[#ffb000] uppercase tracking-widest"
                      style={{ textShadow: '0 0 5px rgba(255, 176, 0, 0.5)' }}
                    >
                      {slide.tag}
                    </span>
                    <h3 className="font-space text-2xl sm:text-3xl md:text-4xl font-semibold uppercase mt-2 mb-4 text-white">
                      {slide.title}
                    </h3>
                    <p className="font-space text-sm sm:text-base text-white/70 leading-relaxed">
                      {slide.description}
                    </p>
                  </div>
                  <div className="flex-1 w-full max-w-lg lg:max-w-xl xl:max-w-2xl">
                    <CpuArchitecture text="CPU" className="w-full h-auto" />
                  </div>
                </div>
              ) : slide.id === 'setup' ? (
                <div className="flex flex-col lg:flex-row gap-8 lg:gap-16 items-center py-8 sm:py-16 lg:py-24">
                  <div className="w-full lg:w-1/2 order-2 lg:order-1 text-left">
                    <span className="font-space text-xs text-[#ffb000] uppercase tracking-widest" style={{ textShadow: '0 0 5px rgba(255, 176, 0, 0.5)' }}>
                      [PHASE 01]
                    </span>
                    <h3 className="font-space text-xl sm:text-2xl md:text-3xl font-semibold uppercase mt-2 mb-4 text-white">
                      {slide.title}
                    </h3>
                    <p className="font-space text-sm text-white/70 leading-relaxed">{slide.description}</p>
                  </div>
                  <div className="w-full lg:w-1/2 order-1 lg:order-2 flex justify-center">
                    <TradingGuardrails />
                  </div>
                </div>
              ) : slide.id === 'connect' ? (
                <div className="py-8 sm:py-16 lg:py-24 w-full">
                  <div className="flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-6 mb-12 max-w-5xl mx-auto">
                    <div className="w-full lg:w-[55%]"><SystemDashboard /></div>
                    <div className="hidden lg:flex items-center flex-shrink-0">
                      <div className="h-px w-12 bg-gradient-to-r from-transparent via-[#ffb000]/30 to-transparent" />
                      <motion.div className="w-10 h-10 rounded-full border border-[#ffb000]/30 bg-[#0a0a0a] flex items-center justify-center mx-3 flex-shrink-0" animate={{ boxShadow: ['0 0 0px rgba(255, 176, 0, 0)', '0 0 15px rgba(255, 176, 0, 0.3)', '0 0 0px rgba(255, 176, 0, 0)'] }} transition={{ duration: 2, repeat: Infinity }}>
                        <Lock className="w-4 h-4 text-[#ffb000]" />
                      </motion.div>
                      <div className="h-px w-12 bg-gradient-to-r from-transparent via-[#ffb000]/30 to-transparent" />
                    </div>
                    <div className="w-full lg:w-[35%] flex justify-center"><MobileConfirmation /></div>
                  </div>
                  <div className="text-left max-w-xl">
                    <span className="font-space text-xs text-[#ffb000] uppercase tracking-widest" style={{ textShadow: '0 0 5px rgba(255, 176, 0, 0.5)' }}>[PHASE 02]</span>
                    <h3 className="font-space text-xl sm:text-2xl md:text-3xl font-semibold uppercase mt-2 mb-4 text-white">{slide.title}</h3>
                    <p className="font-space text-sm text-white/70 leading-relaxed">{slide.description}</p>
                  </div>
                </div>
              ) : slide.id === 'monitor' ? (
                <div className="py-8 sm:py-16 lg:py-24 w-full">
                  <div className="flex flex-col lg:flex-row items-center justify-center gap-8 lg:gap-6 mb-12 max-w-5xl mx-auto">
                    <div className="w-full lg:w-[55%]"><MonitorAlerts /></div>
                    <div className="hidden lg:flex items-center flex-shrink-0">
                      <div className="h-px w-12 bg-gradient-to-r from-transparent via-[#ffb000]/30 to-transparent" />
                      <motion.div className="w-10 h-10 rounded-full border border-[#ffb000]/30 bg-[#0a0a0a] flex items-center justify-center mx-3 flex-shrink-0" animate={{ boxShadow: ['0 0 0px rgba(255, 176, 0, 0)', '0 0 15px rgba(255, 176, 0, 0.3)', '0 0 0px rgba(255, 176, 0, 0)'] }} transition={{ duration: 2, repeat: Infinity }}>
                        <Bell className="w-4 h-4 text-[#ffb000]" />
                      </motion.div>
                      <div className="h-px w-12 bg-gradient-to-r from-transparent via-[#ffb000]/30 to-transparent" />
                    </div>
                    <div className="w-full lg:w-[35%] flex justify-center"><MobileAlert /></div>
                  </div>
                  <div className="text-left max-w-xl">
                    <span className="font-space text-xs text-[#ffb000] uppercase tracking-widest" style={{ textShadow: '0 0 5px rgba(255, 176, 0, 0.5)' }}>[PHASE 03]</span>
                    <h3 className="font-space text-xl sm:text-2xl md:text-3xl font-semibold uppercase mt-2 mb-4 text-white">{slide.title}</h3>
                    <p className="font-space text-sm text-white/70 leading-relaxed">{slide.description}</p>
                  </div>
                </div>
              ) : null}
            </div>
          </div>
        </div>
      ))}
    </section>
  );
}
