export function LogoIcon({ className = "h-9 w-auto" }: { className?: string }) {
  return (
    <img src="/tradencelab_logo.svg" alt="TradenceLab" className={className} />
  );
}

export function LogoText({ className = "h-3 w-auto" }: { className?: string }) {
  return (
    <svg className={className} viewBox="0 0 116 16" fill="none" xmlns="http://www.w3.org/2000/svg" style={{ shapeRendering: 'crispEdges' }}>
      <rect x="0" y="0" width="16" height="3" fill="currentColor"/>
      <rect x="6" y="3" width="4" height="13" fill="currentColor"/>
      <rect x="18" y="0" width="3" height="16" fill="currentColor"/>
      <rect x="21" y="0" width="7" height="3" fill="currentColor"/>
      <rect x="26" y="3" width="3" height="3" fill="currentColor"/>
      <rect x="21" y="6" width="7" height="3" fill="currentColor"/>
      <rect x="25" y="9" width="3" height="3" fill="currentColor"/>
      <rect x="28" y="12" width="3" height="4" fill="currentColor"/>
      <rect x="33" y="3" width="3" height="13" fill="currentColor"/>
      <rect x="36" y="0" width="7" height="3" fill="currentColor"/>
      <rect x="42" y="3" width="3" height="13" fill="currentColor"/>
      <rect x="36" y="7" width="7" height="3" fill="currentColor"/>
      <rect x="48" y="0" width="3" height="16" fill="currentColor"/>
      <rect x="51" y="0" width="5" height="3" fill="currentColor"/>
      <rect x="56" y="3" width="3" height="10" fill="currentColor"/>
      <rect x="51" y="13" width="5" height="3" fill="currentColor"/>
      <rect x="62" y="0" width="3" height="16" fill="currentColor"/>
      <rect x="65" y="0" width="8" height="3" fill="currentColor"/>
      <rect x="65" y="6" width="6" height="3" fill="currentColor"/>
      <rect x="65" y="13" width="8" height="3" fill="currentColor"/>
      <rect x="76" y="0" width="3" height="16" fill="currentColor"/>
      <rect x="79" y="3" width="3" height="3" fill="currentColor"/>
      <rect x="82" y="6" width="3" height="4" fill="currentColor"/>
      <rect x="85" y="0" width="3" height="16" fill="currentColor"/>
      <rect x="91" y="0" width="3" height="16" fill="currentColor"/>
      <rect x="94" y="0" width="7" height="3" fill="currentColor"/>
      <rect x="94" y="13" width="7" height="3" fill="currentColor"/>
      <rect x="103" y="0" width="3" height="16" fill="currentColor"/>
      <rect x="106" y="0" width="10" height="3" fill="currentColor"/>
      <rect x="106" y="6" width="8" height="3" fill="currentColor"/>
      <rect x="106" y="13" width="10" height="3" fill="currentColor"/>
    </svg>
  );
}

export function Logo({ size = 'default', gap }: { size?: 'default' | 'small' | 'auth' | 'landing'; gap?: string }) {
  const iconH = size === 'small' ? 'h-6' : size === 'auth' ? 'h-7' : size === 'landing' ? 'h-6 sm:h-7' : 'h-10 sm:h-11';
  const textH = size === 'small' ? 'h-2' : size === 'auth' ? 'h-2.5' : size === 'landing' ? 'h-2 sm:h-2.5' : 'h-3.5 sm:h-4';
  const labSize = size === 'small' ? 'text-[7px]' : size === 'auth' ? 'text-[8px]' : size === 'landing' ? 'text-[7px] sm:text-[8px]' : 'text-[10px] sm:text-[11px]';
  const verSize = size === 'small' ? 'text-[6px]' : size === 'auth' ? 'text-[7px]' : size === 'landing' ? 'text-[6px] sm:text-[7px]' : 'text-[8px] sm:text-[9px]';

  return (
    <div className={`flex items-center ${gap || 'gap-1.5'}`} aria-label="TradenceLab">
      <div className="text-white flex-shrink-0">
        <LogoIcon className={`${iconH} w-auto`} />
      </div>
      <div className="flex items-baseline gap-0.5">
        <div className="text-white flex-shrink-0">
          <LogoText className={`${textH} w-auto`} />
        </div>
        <span className={`${labSize} font-bold text-[#ffb000] leading-none tracking-tight`}>
          LAB
        </span>
        <span className={`${verSize} text-[#ffb000]/60 leading-none`}>
          v1.0
        </span>
      </div>
    </div>
  );
}
