import type { TranslationBundle } from '../i18n/translations';

interface FooterProps {
  t: TranslationBundle;
  onNavigate: (path: string) => void;
}

export function Footer({ t, onNavigate }: FooterProps) {
  const go = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <footer className="border-t border-[var(--border-gold)] bg-[var(--bg-canvas)] mt-20">
      <div className="max-w-6xl mx-auto px-6 py-10 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-6">
        <div>
          <p className="font-display text-base font-semibold text-[var(--text-primary)]">
            ZERIHUN APK STORE
          </p>
          <p className="text-xs text-[var(--text-muted)] mt-1">
            Verified Android APK Distribution · Copyright {new Date().getFullYear()} ZERIHUN APK STORE
          </p>
        </div>

        <nav
          className="flex flex-wrap items-center gap-6 text-xs font-medium text-[var(--text-secondary)]"
          aria-label="Footer links"
        >
          <a href="/" onClick={(e) => go(e, '/')} className="hover:text-[var(--accent-link)] transition-colors">
            {t.nav.home}
          </a>
          <a
            href="/apps"
            onClick={(e) => go(e, '/apps')}
            className="hover:text-[var(--accent-link)] transition-colors"
          >
            {t.nav.applications}
          </a>
          <a
            href="/developers"
            onClick={(e) => go(e, '/developers')}
            className="hover:text-[var(--accent-link)] transition-colors"
          >
            {t.nav.developers}
          </a>
          <a
            href="/support"
            onClick={(e) => go(e, '/support')}
            className="hover:text-[var(--accent-link)] transition-colors"
          >
            {t.nav.support}
          </a>
          <a
            href="/privacy"
            onClick={(e) => go(e, '/privacy')}
            className="hover:text-[var(--accent-link)] transition-colors"
          >
            {t.nav.privacy}
          </a>
          <a
            href="/terms"
            onClick={(e) => go(e, '/terms')}
            className="hover:text-[var(--accent-link)] transition-colors"
          >
            {t.nav.terms}
          </a>
          <a
            href="/admin"
            onClick={(e) => go(e, '/admin')}
            className="hover:text-[var(--accent-link)] transition-colors"
          >
            {t.nav.adminPortal}
          </a>
        </nav>
      </div>
    </footer>
  );
}
