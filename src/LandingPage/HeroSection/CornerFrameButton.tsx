'use client'

import { useState } from 'react'
import { cn } from '@/lib/utils'

interface CornerFrameAnimatedButtonProps {
  buttonText?: string
  className?: string
  onClick?: () => void
}

const CornerFrameAnimatedButton = ({
  buttonText = 'Hover Button',
  className,
  onClick,
}: CornerFrameAnimatedButtonProps) => {
  const [isHovered, setIsHovered] = useState(false)

  return (
    <button
      type="button"
      className={cn(
        'relative px-3.5 sm:px-4 py-2 bg-transparent border-0 font-semibold text-[9px] sm:text-[10px] md:text-xs tracking-wider',
        'text-white/80 focus-visible:outline-none cursor-pointer transition-all duration-300 whitespace-nowrap',
        className
      )}
      onClick={onClick}
      onMouseEnter={() => setIsHovered(true)}
      onMouseLeave={() => setIsHovered(false)}
    >
      <div className="absolute inset-0 pointer-events-none">
        <div className={`absolute top-0 left-0 w-2 h-2 border-t-[1.5px] border-l-[1.5px] transition-colors duration-300 ${isHovered ? 'border-[#ffb000]' : 'border-white/40'}`} />
        <div className={`absolute top-0 right-0 w-2 h-2 border-t-[1.5px] border-r-[1.5px] transition-colors duration-300 ${isHovered ? 'border-[#ffb000]' : 'border-white/40'}`} />
        <div className={`absolute bottom-0 left-0 w-2 h-2 border-b-[1.5px] border-l-[1.5px] transition-colors duration-300 ${isHovered ? 'border-[#ffb000]' : 'border-white/40'}`} />
        <div className={`absolute bottom-0 right-0 w-2 h-2 border-b-[1.5px] border-r-[1.5px] transition-colors duration-300 ${isHovered ? 'border-[#ffb000]' : 'border-white/40'}`} />
      </div>

      <div 
        className={`absolute inset-0 bg-[#ffb000] transition-opacity duration-300 ${
          isHovered ? 'opacity-100' : 'opacity-0'
        }`} 
      />

      <span
        className={`relative z-10 uppercase transition-colors duration-300 ${
          isHovered ? 'text-[#0a0a0a]' : 'text-white/80'
        }`}
      >
        {buttonText}
      </span>
    </button>
  )
}

export { CornerFrameAnimatedButton }
