// ============================================================
// Hero Video Background — Replaces GLSL + LaserFlow
// ============================================================
import { useRef, useEffect } from 'react';

export function HeroVideoBackground() {
  const videoRef = useRef<HTMLVideoElement>(null);

  useEffect(() => {
    if (videoRef.current) {
      videoRef.current.play().catch(() => {});
    }
  }, []);

  return (
    <div className="absolute inset-0 w-full h-full overflow-hidden z-[1]">
      {/* Dark overlay for readability */}
      <div className="absolute inset-0 bg-black/30 z-[1]" />
      
      {/* Video */}
      <video
        ref={videoRef}
        className="absolute inset-0 min-w-full min-h-full object-cover w-auto h-auto"
        autoPlay
        loop
        muted
        playsInline
        preload="auto"
      >
        <source 
          src="https://videos.pexels.com/video-files/8128311/8128311-uhd_2560_1440_25fps.mp4" 
          type="video/mp4" 
        />
      </video>
      
      {/* Bottom gradient fade */}
      <div 
        className="absolute bottom-0 left-0 right-0 h-32 z-[2]"
        style={{
          background: 'linear-gradient(to top, rgba(10,10,10,0.8) 0%, transparent 100%)',
        }}
      />
    </div>
  );
}
