export function HeroHeader() {
  return (
    <h1
      className="font-riosark font-black leading-[0.78] text-white uppercase"
    >
      <span className="block tracking-[-0.04em] md:tracking-[-0.05em]" style={{ fontSize: 'clamp(5rem, 10vw, 12rem)' }}>Human</span>
      <span className="block tracking-[-0.04em]" style={{ fontSize: 'clamp(3.5rem, 8vw, 9.5rem)', color: 'rgba(255, 255, 255, 0.35)' }}>Edge</span>
    </h1>
  );
}
