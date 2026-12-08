import { useState } from 'react';
import { Bell, Bookmark, Download, Globe, Moon, Sun, WifiOff, X } from 'lucide-react';
import { LANGUAGE_LABELS } from '../i18n/translations';
import type { LanguageCode, TranslationBundle } from '../i18n/translations';
import { useOnlineStatus, usePWAInstall } from '../hooks/usePWAInstall';
import type { UpdateAlert } from '../hooks/useFavorites';
import { formatDate } from '../lib/format';

interface StoreUtilityBarProps {
  theme: 'dark' | 'light';
  onToggleTheme: () => void;
  language: LanguageCode;
  onChangeLanguage: (lang: LanguageCode) => void;
  favoritesCount: number;
  onOpenSaved: () => void;
  updates: UpdateAlert[];
  onMarkUpdatesSeen: () => void;
  onSelectApp: (id: string) => void;
  t: TranslationBundle;
}

export function StoreUtilityBar({
  theme,
  onToggleTheme,
  language,
  onChangeLanguage,
  favoritesCount,
  onOpenSaved,
  updates,
  onMarkUpdatesSeen,
  onSelectApp,
  t,
}: StoreUtilityBarProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const isOnline = useOnlineStatus();
  const [showUpdates, setShowUpdates] = useState(false);
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  return (
    <>
      <div className="border-b border-[var(--border-subtle)] bg-[var(--bg-surface)]">
        <div className="max-w-6xl mx-auto px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Left: Language Selector + Theme Switch */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="inline-flex items-center gap-1.5 text-xs text-[var(--text-secondary)]">
              <Globe className="w-3.5 h-3.5 text-[var(--accent-gold)]" aria-hidden="true" />
              <select
                value={language}
                onChange={(e) => onChangeLanguage(e.target.value as LanguageCode)}
                aria-label="Select store language"
                className="bg-transparent text-xs font-medium text-[var(--text-primary)] focus:outline-none cursor-pointer py-1 pr-1"
              >
                {(Object.keys(LANGUAGE_LABELS) as LanguageCode[]).map((code) => (
                  <option key={code} value={code} className="bg-[var(--bg-surface)] text-[var(--text-primary)]">
                    {LANGUAGE_LABELS[code]}
                  </option>
                ))}
              </select>
            </div>

            <span className="text-[var(--border-subtle)]" aria-hidden="true">
              |
            </span>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)] transition-colors whitespace-nowrap cursor-pointer"
            >
              {theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                  <span>{t.toolbar.themeLight}</span>
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                  <span>{t.toolbar.themeDark}</span>
                </>
              )}
            </button>
          </div>

          {/* Right: Saved Bookmarks, Update Alerts, PWA Install */}
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={onOpenSaved}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Bookmark className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
              <span>
                {t.toolbar.saved} (<span className="font-mono tabular-nums">{favoritesCount}</span>)
              </span>
            </button>

            <div className="relative">
              <button
                type="button"
                onClick={() => setShowUpdates((prev) => !prev)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Bell className="w-3.5 h-3.5 text-[var(--accent-gold)]" />
                <span>
                  {t.toolbar.updates} (<span className="font-mono tabular-nums">{updates.length}</span>)
                </span>
              </button>

              {showUpdates && (
                <div className="absolute right-0 mt-2 w-80 max-w-[90vw] rounded-xl bg-[var(--bg-surface)] border border-[var(--border-gold)] shadow-xl z-50 p-4 space-y-3">
                  <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-2.5">
                    <span className="text-xs font-semibold text-[var(--text-primary)]">
                      Application Update Alerts
                    </span>
                    <div className="flex items-center gap-2">
                      {updates.length > 0 && (
                        <button
                          type="button"
                          onClick={() => {
                            onMarkUpdatesSeen();
                            setShowUpdates(false);
                          }}
                          className="text-xs text-[var(--accent-link)] hover:underline cursor-pointer"
                        >
                          Mark seen
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowUpdates(false)}
                        aria-label="Close updates panel"
                        className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {updates.length === 0 ? (
                    <p className="text-xs text-[var(--text-secondary)] py-3 text-center">
                      All tracked applications are up to date.
                    </p>
                  ) : (
                    <ul className="space-y-2 max-h-64 overflow-y-auto">
                      {updates.map((alert) => (
                        <li key={alert.app.id}>
                          <button
                            type="button"
                            onClick={() => {
                              setShowUpdates(false);
                              onSelectApp(alert.app.id);
                            }}
                            className="w-full text-left p-2.5 rounded-lg hover:bg-[var(--bg-surface-alt)] transition-colors cursor-pointer"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-semibold text-[var(--text-primary)] truncate">
                                {alert.app.name}
                              </span>
                              <span className="text-xs font-mono text-[var(--accent-gold)] shrink-0">
                                v{alert.app.version}
                              </span>
                            </div>
                            <p className="text-xs text-[var(--text-muted)] mt-0.5 truncate">
                              {alert.previousVersion
                                ? `Updated from v${alert.previousVersion}`
                                : `Released ${formatDate(alert.app.updatedAt)}`}
                              {alert.isBookmarked ? ' · Saved app' : ''}
                            </p>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              )}
            </div>

            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-surface-alt)] border border-[var(--border-gold)] text-xs font-semibold text-[var(--accent-link)] hover:bg-[var(--accent-gold)] hover:text-[var(--accent-gold-text)] transition-colors whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t.toolbar.installPwa}</span>
              </button>
            )}

            {!isInstalled && !isInstallable && isIOS && (
              <button
                type="button"
                onClick={() => setShowIOSGuide(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-surface-alt)] border border-[var(--border-gold)] text-xs font-semibold text-[var(--accent-link)] whitespace-nowrap cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>{t.toolbar.installIos}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {!isOnline && (
        <div className="bg-amber-900/80 text-amber-50 text-xs py-2 px-6 flex items-center justify-center gap-2 border-b border-amber-500/40">
          <WifiOff className="w-3.5 h-3.5 shrink-0" />
          <span>{t.toolbar.offlineNotice}</span>
        </div>
      )}

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
          <div className="w-full max-w-sm rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-gold)] p-6 space-y-4">
            <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
              Install ZERIHUN APK STORE on iOS
            </h3>
            <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
              1. Tap the <strong>Share</strong> icon in the Safari toolbar.
              <br />
              2. Scroll down and tap <strong>Add to Home Screen</strong>.
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2.5 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-text)] text-xs font-semibold cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}
    </>
  );
}
