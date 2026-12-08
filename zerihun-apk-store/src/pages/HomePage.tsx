import { useState } from 'react';
import { ArrowRight, Search } from 'lucide-react';
import type { AppRecord } from '../types/app';
import type { TranslationBundle } from '../i18n/translations';
import { formatDownloads } from '../lib/format';
import { AppCard } from '../components/AppCard';

interface HomePageProps {
  apps: AppRecord[];
  loading: boolean;
  error: string | null;
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (id: string) => void;
  onRetry: () => void;
  onSelectApp: (id: string) => void;
  onSelectDeveloper: (slug: string) => void;
  onDownloadApp: (app: AppRecord) => Promise<void>;
  onSearchSubmit: (query: string) => void;
  onNavigateApps: (sort?: 'latest' | 'downloads') => void;
  t: TranslationBundle;
}

export function HomePage({
  apps,
  loading,
  error,
  isFavorite,
  onToggleFavorite,
  onRetry,
  onSelectApp,
  onSelectDeveloper,
  onDownloadApp,
  onSearchSubmit,
  onNavigateApps,
  t,
}: HomePageProps) {
  const [heroQuery, setHeroQuery] = useState('');

  const featuredApps = apps.filter((a) => a.featured).slice(0, 3);
  const mostDownloadedApps = [...apps].sort((a, b) => b.downloads - a.downloads).slice(0, 3);
  const latestApps = [...apps]
    .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
    .slice(0, 6);
  const totalDownloads = apps.reduce((sum, a) => sum + a.downloads, 0);
  const activeCategories = new Set(apps.map((a) => a.category)).size;

  const handleHeroSearch = (e: React.FormEvent) => {
    e.preventDefault();
    onSearchSubmit(heroQuery);
  };

  return (
    <main className="max-w-6xl mx-auto px-6">
      {/* Hero Split */}
      <section className="pt-10 pb-12 lg:pt-14 lg:pb-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-between bg-[var(--bg-surface)] border border-[var(--border-gold)] rounded-2xl p-8 sm:p-10">
            <div>
              <p className="text-xs font-medium tracking-wider text-[var(--accent-link)]">
                {t.home.eyebrow}
              </p>
              <h1 className="mt-4 font-display text-3xl sm:text-5xl font-bold text-[var(--text-primary)] leading-[1.12] tracking-tight">
                {t.home.heroTitle}
              </h1>
              <p className="mt-5 text-base text-[var(--text-secondary)] leading-relaxed max-w-xl">
                {t.home.heroSubtitle}
              </p>
            </div>

            <div className="mt-8 space-y-5">
              <form onSubmit={handleHeroSearch} className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search
                    className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
                    aria-hidden="true"
                  />
                  <input
                    type="search"
                    value={heroQuery}
                    onChange={(e) => setHeroQuery(e.target.value)}
                    placeholder={t.home.searchPlaceholder}
                    aria-label={t.home.searchPlaceholder}
                    className="w-full h-11 pl-10 pr-4 rounded-xl bg-[var(--bg-input)] border border-[var(--border-gold)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
                  />
                </div>
                <button
                  type="submit"
                  className="h-11 px-6 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-text)] text-sm font-semibold hover:bg-[var(--accent-gold-hover)] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.home.searchButton}
                </button>
              </form>

              <div className="flex items-center gap-6 pt-1">
                <button
                  type="button"
                  onClick={() => onNavigateApps('latest')}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-[var(--accent-link)] hover:underline transition-colors cursor-pointer"
                >
                  <span>{t.home.exploreButton}</span>
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>

          <div className="lg:col-span-5 relative rounded-2xl overflow-hidden border border-[var(--border-gold)] bg-[#0a1b13] min-h-[260px]">
            <img
              src="/src/assets/images/hero_apk_showcase_1796733242381.jpg"
              alt="Matte black Android smartphone resting on dark forest green marble with warm gold lighting"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#06110c]/88 via-[#06110c]/25 to-transparent pointer-events-none" />
            <div className="absolute bottom-5 left-6 right-6">
              <p className="text-xs font-mono text-[#d4af37] tabular-nums">
                {t.home.heroCaptionTitle}
              </p>
              <p className="mt-1 text-sm font-medium text-[#f6f4ee]">{t.home.heroCaptionSub}</p>
            </div>
          </div>
        </div>

        {/* Full-Width Store Metrics Strip */}
        <div className="mt-6 grid grid-cols-1 sm:grid-cols-3 bg-[var(--bg-surface)] border border-[var(--border-gold)] rounded-2xl divide-y sm:divide-y-0 sm:divide-x divide-[var(--border-subtle)]">
          <div className="px-6 py-5">
            <p className="text-xs text-[var(--text-muted)]">{t.home.statPackages}</p>
            <p className="mt-1 text-2xl font-semibold text-[var(--text-primary)] font-mono tabular-nums">
              {loading ? '—' : apps.length}
            </p>
          </div>
          <div className="px-6 py-5">
            <p className="text-xs text-[var(--text-muted)]">{t.home.statDownloads}</p>
            <p className="mt-1 text-2xl font-semibold text-[var(--accent-gold)] font-mono tabular-nums">
              {loading ? '—' : formatDownloads(totalDownloads)}
            </p>
          </div>
          <div className="px-6 py-5">
            <p className="text-xs text-[var(--text-muted)]">{t.home.statCategories}</p>
            <p className="mt-1 text-2xl font-semibold text-[var(--text-primary)] font-mono tabular-nums">
              {loading ? '—' : activeCategories}
            </p>
          </div>
        </div>
      </section>

      {error && (
        <div className="my-6 rounded-xl bg-red-950/60 border border-red-500/40 px-5 py-4 flex items-center justify-between gap-4">
          <p className="text-sm text-red-200">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="px-4 py-1.5 rounded-lg bg-red-500/20 text-red-100 text-xs font-semibold hover:bg-red-500/30 transition-colors shrink-0 cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Featured Applications */}
      <section className="py-10 border-t border-[var(--border-subtle)]">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              {t.home.featuredTitle}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{t.home.featuredSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateApps('latest')}
            className="text-sm font-medium text-[var(--accent-link)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.home.viewAll}
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-64 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 animate-pulse"
              />
            ))}
          </div>
        ) : featuredApps.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {featuredApps.map((app) => (
              <AppCard
                key={app.id}
                app={app}
                isFavorite={isFavorite(app.id)}
                onToggleFavorite={onToggleFavorite}
                onSelect={onSelectApp}
                onSelectDeveloper={onSelectDeveloper}
                onDownload={onDownloadApp}
                t={t}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-8 text-center">
            <p className="text-sm text-[var(--text-secondary)]">
              No featured applications selected yet. Browse the catalog below.
            </p>
          </div>
        )}
      </section>

      {/* Most Downloaded Applications */}
      <section className="py-10 border-t border-[var(--border-subtle)]">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              {t.home.mostDownloadedTitle}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">
              {t.home.mostDownloadedSubtitle}
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateApps('downloads')}
            className="text-sm font-medium text-[var(--accent-link)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.home.viewAll}
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-64 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 animate-pulse"
              />
            ))}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {mostDownloadedApps.map((app) => (
              <AppCard
                key={app.id}
                app={app}
                isFavorite={isFavorite(app.id)}
                onToggleFavorite={onToggleFavorite}
                onSelect={onSelectApp}
                onSelectDeveloper={onSelectDeveloper}
                onDownload={onDownloadApp}
                t={t}
              />
            ))}
          </div>
        )}
      </section>

      {/* Latest Applications */}
      <section className="py-10 border-t border-[var(--border-subtle)]">
        <div className="flex items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold text-[var(--text-primary)]">
              {t.home.latestTitle}
            </h2>
            <p className="mt-1.5 text-sm text-[var(--text-secondary)]">{t.home.latestSubtitle}</p>
          </div>
          <button
            type="button"
            onClick={() => onNavigateApps('latest')}
            className="text-sm font-medium text-[var(--accent-link)] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
          >
            {t.home.viewAll}
          </button>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="h-64 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 animate-pulse"
              />
            ))}
          </div>
        ) : latestApps.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {latestApps.map((app) => (
              <AppCard
                key={app.id}
                app={app}
                isFavorite={isFavorite(app.id)}
                onToggleFavorite={onToggleFavorite}
                onSelect={onSelectApp}
                onSelectDeveloper={onSelectDeveloper}
                onDownload={onDownloadApp}
                t={t}
              />
            ))}
          </div>
        ) : (
          <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-gold)] p-12 text-center">
            <p className="text-base font-medium text-[var(--text-primary)]">
              No applications published yet
            </p>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">
              Sign in through the Admin Portal to upload your first Android APK release.
            </p>
          </div>
        )}
      </section>
    </main>
  );
}
