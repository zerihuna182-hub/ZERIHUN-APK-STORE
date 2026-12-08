import { useEffect, useState } from 'react';
import { ArrowLeft, Star, UserCheck } from 'lucide-react';
import type { AppRecord, DeveloperProfile } from '../types/app';
import type { TranslationBundle } from '../i18n/translations';
import { fetchDeveloperBySlug, fetchDevelopers } from '../lib/api';
import { formatDownloads } from '../lib/format';
import { AppCard } from '../components/AppCard';

interface DevelopersPageProps {
  selectedSlug?: string;
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (id: string) => void;
  onSelectDeveloper: (slug: string) => void;
  onBackToDirectory: () => void;
  onSelectApp: (id: string) => void;
  onDownloadApp: (app: AppRecord) => Promise<void>;
  t: TranslationBundle;
}

export function DevelopersPage({
  selectedSlug,
  isFavorite,
  onToggleFavorite,
  onSelectDeveloper,
  onBackToDirectory,
  onSelectApp,
  onDownloadApp,
  t,
}: DevelopersPageProps) {
  const [developers, setDevelopers] = useState<DeveloperProfile[]>([]);
  const [activeDev, setActiveDev] = useState<DeveloperProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        if (selectedSlug) {
          const prof = await fetchDeveloperBySlug(selectedSlug);
          if (!cancelled) setActiveDev(prof);
        } else {
          const list = await fetchDevelopers();
          if (!cancelled) {
            setActiveDev(null);
            setDevelopers(list);
          }
        }
      } catch (err) {
        if (!cancelled) {
          setError(err instanceof Error ? err.message : 'Unable to load developer information.');
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();
    return () => {
      cancelled = true;
    };
  }, [selectedSlug]);

  if (loading) {
    return (
      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="h-10 w-60 rounded bg-[var(--bg-surface)] animate-pulse mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className="h-44 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] animate-pulse"
            />
          ))}
        </div>
      </main>
    );
  }

  if (error) {
    return (
      <main className="max-w-3xl mx-auto px-6 py-16 text-center">
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-red-500/35 p-10">
          <p className="text-sm text-red-300">{error}</p>
          {selectedSlug && (
            <button
              type="button"
              onClick={onBackToDirectory}
              className="mt-5 px-5 py-2 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-text)] text-xs font-semibold cursor-pointer"
            >
              All Developers
            </button>
          )}
        </div>
      </main>
    );
  }

  if (selectedSlug && activeDev) {
    return (
      <main className="max-w-6xl mx-auto px-6 py-10 space-y-8">
        <button
          type="button"
          onClick={onBackToDirectory}
          className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent-link)] cursor-pointer"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>All Developers</span>
        </button>

        <section className="bg-[var(--bg-surface)] border border-[var(--border-gold)] rounded-2xl p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-5">
            <div className="w-16 h-16 rounded-2xl bg-[var(--bg-surface-alt)] border border-[var(--border-gold)] flex items-center justify-center text-[var(--accent-gold)] shrink-0">
              <UserCheck className="w-7 h-7" />
            </div>
            <div>
              <p className="text-xs font-medium text-[var(--accent-link)]">Verified Android Publisher</p>
              <h1 className="mt-1 font-display text-3xl font-bold text-[var(--text-primary)]">
                {activeDev.developer}
              </h1>
              <p className="mt-1 text-xs text-[var(--text-muted)]">
                {activeDev.categories.join(' · ')}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-3 gap-6 border-t md:border-t-0 md:border-l border-[var(--border-subtle)] pt-4 md:pt-0 md:pl-8">
            <div>
              <p className="text-xs text-[var(--text-muted)]">Releases</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[var(--text-primary)] tabular-nums">
                {activeDev.appCount}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">Downloads</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[var(--accent-gold)] tabular-nums">
                {formatDownloads(activeDev.totalDownloads)}
              </p>
            </div>
            <div>
              <p className="text-xs text-[var(--text-muted)]">Avg Rating</p>
              <p className="mt-1 font-mono text-xl font-semibold text-[var(--text-primary)] tabular-nums">
                {activeDev.averageRating > 0 ? `${activeDev.averageRating.toFixed(1)} ★` : '—'}
              </p>
            </div>
          </div>
        </section>

        <section>
          <h2 className="font-display text-2xl font-bold text-[var(--text-primary)] mb-6">
            Published APK Packages
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {activeDev.apps.map((app) => (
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
        </section>
      </main>
    );
  }

  return (
    <main className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      <div className="pb-6 border-b border-[var(--border-subtle)]">
        <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
          Verified Developers
        </h1>
        <p className="mt-2 text-sm text-[var(--text-secondary)]">
          Explore independent Android studios and publishers distributing signed APK packages here.
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {developers.map((dev) => (
          <button
            key={dev.developerSlug}
            type="button"
            onClick={() => onSelectDeveloper(dev.developerSlug)}
            className="text-left bg-[var(--bg-surface)] border border-[var(--border-gold)] hover:border-[var(--accent-gold)] rounded-2xl p-6 transition-all hover:-translate-y-0.5 cursor-pointer"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="w-11 h-11 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-gold)] flex items-center justify-center text-[var(--accent-gold)]">
                <UserCheck className="w-5 h-5" />
              </div>
              {dev.averageRating > 0 && (
                <span className="inline-flex items-center gap-1 text-xs font-mono text-[var(--accent-link)]">
                  <Star className="w-3.5 h-3.5 fill-current" />
                  <span>{dev.averageRating.toFixed(1)}</span>
                </span>
              )}
            </div>
            <h2 className="mt-4 text-lg font-semibold text-[var(--text-primary)]">
              {dev.developer}
            </h2>
            <p className="mt-1 text-xs text-[var(--text-muted)]">
              {dev.categories.join(' · ')}
            </p>
            <div className="mt-5 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between text-xs font-mono tabular-nums text-[var(--text-secondary)]">
              <span>{dev.appCount} app{dev.appCount === 1 ? '' : 's'}</span>
              <span className="text-[var(--accent-gold)]">
                {formatDownloads(dev.totalDownloads)} downloads
              </span>
            </div>
          </button>
        ))}
      </div>
    </main>
  );
}
