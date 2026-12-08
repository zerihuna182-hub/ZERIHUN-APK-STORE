import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import type { TranslationBundle } from '../i18n/translations';

export type RoutePath =
  | { page: 'home' }
  | { page: 'apps' }
  | { page: 'detail'; id: string }
  | { page: 'developers' }
  | { page: 'developer'; slug: string }
  | { page: 'support' }
  | { page: 'privacy' }
  | { page: 'terms' }
  | { page: 'admin' };

interface NavbarProps {
  currentPage: RoutePath['page'];
  isAdminAuthenticated: boolean;
  t: TranslationBundle;
  onNavigate: (path: string) => void;
}

export function Navbar({ currentPage, isAdminAuthenticated, t, onNavigate }: NavbarProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLink = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    setMobileOpen(false);
    onNavigate(path);
  };

  const navLinkClass = (active: boolean) =>
    `text-sm font-medium whitespace-nowrap shrink-0 transition-colors duration-150 pb-0.5 border-b ${
      active
        ? 'text-[var(--text-primary)] border-[var(--accent-gold)]'
        : 'text-[var(--text-secondary)] border-transparent hover:text-[var(--text-primary)] hover:border-[var(--accent-gold)]/50'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[var(--bg-canvas)]/92 backdrop-blur-md border-b border-[var(--border-gold)]">
      <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Wordmark */}
        <a
          href="/"
          onClick={(e) => handleLink(e, '/')}
          className="font-display text-lg sm:text-xl font-bold tracking-wide text-[var(--text-primary)] hover:text-[var(--accent-link)] transition-colors whitespace-nowrap shrink-0"
        >
          ZERIHUN APK STORE
        </a>

        {/* Zone 2: 4 Clean Single-Line Text Links */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          <a href="/" onClick={(e) => handleLink(e, '/')} className={navLinkClass(currentPage === 'home')}>
            {t.nav.home}
          </a>
          <a
            href="/apps"
            onClick={(e) => handleLink(e, '/apps')}
            className={navLinkClass(currentPage === 'apps' || currentPage === 'detail')}
          >
            {t.nav.applications}
          </a>
          <a
            href="/developers"
            onClick={(e) => handleLink(e, '/developers')}
            className={navLinkClass(currentPage === 'developers' || currentPage === 'developer')}
          >
            {t.nav.developers}
          </a>
          <a
            href="/support"
            onClick={(e) => handleLink(e, '/support')}
            className={navLinkClass(currentPage === 'support')}
          >
            {t.nav.support}
          </a>
        </nav>

        {/* Zone 3: 1 Primary Action */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('/admin')}
            className="hidden md:inline-flex items-center justify-center px-4 py-2 text-xs font-semibold tracking-wide rounded-lg bg-[var(--accent-gold)] text-[var(--accent-gold-text)] hover:bg-[var(--accent-gold-hover)] transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-gold)]"
          >
            {isAdminAuthenticated ? t.nav.adminConsole : t.nav.adminPortal}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-[var(--border-gold)] text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)] transition-colors cursor-pointer"
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-[var(--border-gold)] bg-[var(--bg-surface)] px-6 py-4 space-y-3">
          <div className="flex flex-col space-y-2">
            <a
              href="/"
              onClick={(e) => handleLink(e, '/')}
              className="py-2 text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent-link)]"
            >
              {t.nav.home}
            </a>
            <a
              href="/apps"
              onClick={(e) => handleLink(e, '/apps')}
              className="py-2 text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent-link)]"
            >
              {t.nav.applications}
            </a>
            <a
              href="/developers"
              onClick={(e) => handleLink(e, '/developers')}
              className="py-2 text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent-link)]"
            >
              {t.nav.developers}
            </a>
            <a
              href="/support"
              onClick={(e) => handleLink(e, '/support')}
              className="py-2 text-sm font-medium text-[var(--text-primary)] hover:text-[var(--accent-link)]"
            >
              {t.nav.support}
            </a>
            <a
              href="/privacy"
              onClick={(e) => handleLink(e, '/privacy')}
              className="py-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent-link)]"
            >
              {t.nav.privacy}
            </a>
            <a
              href="/terms"
              onClick={(e) => handleLink(e, '/terms')}
              className="py-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent-link)]"
            >
              {t.nav.terms}
            </a>
          </div>
          <div className="pt-2 border-t border-[var(--border-subtle)]">
            <button
              type="button"
              onClick={() => {
                setMobileOpen(false);
                onNavigate('/admin');
              }}
              className="w-full py-2.5 px-4 text-sm font-semibold rounded-lg bg-[var(--accent-gold)] text-[var(--accent-gold-text)] hover:bg-[var(--accent-gold-hover)] transition-colors cursor-pointer"
            >
              {isAdminAuthenticated ? t.nav.adminConsole : t.nav.adminPortal}
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
