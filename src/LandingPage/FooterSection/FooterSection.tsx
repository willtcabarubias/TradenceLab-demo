export default function FooterSection() {
  return (
    <footer className="border-t border-[var(--lp-border)] py-8 px-4">
      <div className="max-w-6xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4">
        <p className="text-[var(--lp-text-muted)] font-space text-xs">© 2026 TradenceLab. All rights reserved.</p>
        <div className="flex gap-4">
          <a href="#" className="text-[var(--lp-text-muted)] hover:text-[var(--lp-text-secondary)] font-space text-xs">Privacy</a>
          <a href="#" className="text-[var(--lp-text-muted)] hover:text-[var(--lp-text-secondary)] font-space text-xs">Terms</a>
          <a href="mailto:support@tradencelab.com" className="text-[var(--lp-text-muted)] hover:text-[var(--lp-text-secondary)] font-space text-xs">Contact</a>
        </div>
      </div>
    </footer>
  );
}
