interface DotGridProps {
  /** Mask direction for fade effect */
  maskDirection?: 'top' | 'bottom' | 'none';
  /** Overall opacity of the grid */
  opacity?: number;
  /** Size of each dot cell */
  dotSize?: string;
  /** Additional className */
  className?: string;
}

export function DotGrid({ 
  maskDirection = 'none',
  opacity = 0.2,
  dotSize = '8px',
  className = ''
}: DotGridProps) {
  const maskStyles: Record<string, string> = {
    top: 'linear-gradient(to bottom, rgba(0,0,0,0) 0%, rgba(0,0,0,0.5) 30%, rgba(0,0,0,1) 100%)',
    bottom: 'linear-gradient(to bottom, rgba(0,0,0,1) 0%, rgba(0,0,0,1) 60%, rgba(0,0,0,0) 100%)',
    none: 'none'
  };

  return (
    <div 
      className={`absolute inset-0 pointer-events-none ${className}`}
      style={{
        opacity,
        backgroundImage: 'radial-gradient(rgba(255,255,255,0.3) 1px, transparent 1px)',
        backgroundSize: `${dotSize} ${dotSize}`,
        maskImage: maskStyles[maskDirection],
        WebkitMaskImage: maskStyles[maskDirection]
      }} 
      aria-hidden="true"
    />
  );
}
