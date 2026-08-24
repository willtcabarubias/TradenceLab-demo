interface LineGridProps {
  /** Overall opacity of the grid */
  opacity?: number;
  /** Size of each grid cell */
  gridSize?: string;
  /** Additional className */
  className?: string;
}

export function LineGrid({ 
  opacity = 0.15,
  gridSize = '24px',
  className = ''
}: LineGridProps) {
  return (
    <div 
      className={`absolute inset-0 pointer-events-none ${className}`}
      style={{
        opacity,
        backgroundImage: 'linear-gradient(rgba(255,255,255,0.2) 1px, transparent 1px), linear-gradient(90deg, rgba(255,255,255,0.2) 1px, transparent 1px)',
        backgroundSize: `${gridSize} ${gridSize}`
      }} 
      aria-hidden="true"
    />
  );
}
