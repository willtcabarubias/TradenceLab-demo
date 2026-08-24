import { Link } from 'react-router-dom';

interface NavMobileMenuProps {
  isOpen: boolean;
  onClose: () => void;
}

export function NavMobileMenu({ isOpen, onClose }: NavMobileMenuProps) {
  if (!isOpen) return null;

  return (
    <div className="md:hidden border border-[var(--lp-border)] bg-[var(--lp-bg-primary)] p-4 mb-2">
      <nav className="flex flex-col gap-3">
        <a href="#features" onClick={onClose} className="text-xs text-white uppercase py-1">
          {'>'} Features
        </a>
        <a href="#support" onClick={onClose} className="text-xs text-white uppercase py-1">
          {'>'} Support
        </a>
        <div className="border-t border-[var(--lp-border)] my-2" />
        <Link to="/login" onClick={onClose} className="bg-[var(--lp-accent)] px-4 py-2 text-xs uppercase text-center text-[var(--lp-bg-primary)] font-medium hover:bg-[var(--lp-accent)]/90 transition-all">
          GET STARTED
        </Link>
      </nav>
    </div>
  );
}
