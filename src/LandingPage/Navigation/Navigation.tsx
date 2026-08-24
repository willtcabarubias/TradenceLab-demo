import { useState } from 'react';
import { Link } from 'react-router-dom';
import { NavLogo } from './NavLogo';
import { NavLinks } from './NavLinks';
import { NavMobileMenu } from './NavMobileMenu';
import { MenuToggleIcon } from './MenuToggleIcon';
import { Button } from "./Button";

function SignInButton() {
  return (
    <div className="inline-flex rounded-lg shadow-sm shadow-black/5">
      <Button
        className="bg-[var(--lp-accent)] text-[var(--lp-bg-primary)] hover:bg-[var(--lp-accent)]/90 focus-visible:z-10 h-7 px-2 text-[10px]"
        asChild
      >
        <Link to="/login">Sign in</Link>
      </Button>
    </div>
  );
}

export function Navigation() {
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);

  return (
    <header
      className="fixed top-0 left-0 right-0 z-[var(--lp-z-modal)]"
      role="banner"
    >
      {/* Gradient overlay */}
      <div 
        className="absolute inset-x-0 top-0 bottom-0 pointer-events-none"
        style={{
          height: '120px',
          background: 'linear-gradient(to bottom, rgba(0,0,0,0.85) 0%, rgba(0,0,0,0.6) 35%, rgba(0,0,0,0.2) 65%, transparent 100%)',
        }}
      />
      <div className="relative max-w-6xl mx-auto">
        <div className="flex items-center justify-between h-12 px-3">
          <NavLogo />
          
          <div className="hidden md:flex items-center gap-1">
            <NavLinks />
            <SignInButton />
          </div>

          <div className="md:hidden flex items-center gap-0 ml-0.5">
            <SignInButton />
            <button
              onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
              className="flex items-center justify-center w-10 h-10 text-[var(--lp-text-primary)] hover:text-white transition-colors"
              aria-expanded={isMobileMenuOpen}
              aria-label="Toggle navigation menu"
            >
              <MenuToggleIcon open={isMobileMenuOpen} className="w-7 h-7" duration={500} />
            </button>
          </div>
        </div>

        <NavMobileMenu isOpen={isMobileMenuOpen} onClose={() => setIsMobileMenuOpen(false)} />
      </div>
    </header>
  );
}
