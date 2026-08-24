import UnicornScene from "unicornstudio-react";

export function UnicornHeroScene() {
  return (
    <div className="w-full overflow-hidden">
      <div 
        className="w-full md:w-[150%] lg:w-[200%] md:-translate-x-[17%] lg:-translate-x-[25%] relative" 
        style={{ 
          height: '85vh',
          transform: 'scaleY(-1)',
        }}
      >
        <UnicornScene 
          projectId="ypSbYAZHw2FhKdgNvJI7" 
          sdkUrl="https://cdn.jsdelivr.net/gh/hiunicornstudio/unicornstudio.js@v2.1.12/dist/unicornStudio.umd.js"
          width="100%" 
          height="100%" 
        />
        <style>{`
          [data-us-project] > div:last-child,
          .us-watermark,
          a[href*="unicorn.studio"] {
            display: none !important;
            visibility: hidden !important;
            opacity: 0 !important;
            height: 0 !important;
            width: 0 !important;
            overflow: hidden !important;
            pointer-events: none !important;
          }
        `}</style>
      </div>
    </div>
  );
}
