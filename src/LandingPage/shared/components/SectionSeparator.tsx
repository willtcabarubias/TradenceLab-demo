interface SectionSeparatorProps {
  /** Height of the stripe area */
  height?: string;
  /** Background color to match section */
  bgColor?: string;
  /** Opacity of the stripe lines */
  stripeOpacity?: number;
  /** Additional className */
  className?: string;
}

export function SectionSeparator({ 
  height = 'h-24',
  bgColor = '#0a0a0a',
  stripeOpacity = 0.1,
  className = ''
}: SectionSeparatorProps) {
  return (
    <div className={`relative ${className}`}>
      <div className="border-t border-white/10" />
      <div className={`relative ${height} overflow-hidden`}>
        <div className="absolute inset-0" style={{
          background: `repeating-linear-gradient(
            -45deg,
            ${bgColor},
            ${bgColor} 8px,
            rgba(255,255,255,${stripeOpacity}) 8px,
            rgba(255,255,255,${stripeOpacity}) 9px
          )`
        }} />
      </div>
      <div className="border-b border-white/10" />
    </div>
  );
}
