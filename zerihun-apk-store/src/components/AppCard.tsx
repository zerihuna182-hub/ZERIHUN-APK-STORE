import { useState } from 'react';
import { Bookmark, Download, Loader2, Star } from 'lucide-react';
import type { AppRecord } from '../types/app';
import type { TranslationBundle } from '../i18n/translations';
import { formatBytes, formatDownloads } from '../lib/format';
import { AppIcon } from './AppIcon';

interface AppCardProps {
  app: AppRecord;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onSelect: (id: string) => void;
  onSelectDeveloper: (slug: string) => void;
  onDownload: (app: AppRecord) => Promise<void>;
  t: TranslationBundle;
}

export function AppCard({
  app,
  isFavorite,
  onToggleFavorite,
  onSelect,
  onSelectDeveloper,
  onDownload,
  t,
}: AppCardProps) {
  const [downloading, setDownloading] = useState(false);

  const handleDownloadClick = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (downloading) return;
    setDownloading(true);
    try {
      await onDownload(app);
    } finally {
      setDownloading(false);
    }
  };

  const handleBookmarkClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onToggleFavorite(app.id);
  };

  const handleDeveloperClick = (e: React.MouseEvent) => {
    e.stopPropagation();
    onSelectDeveloper(app.developerSlug);
  };

  return (
    <article
      onClick={() => onSelect(app.id)}
      onKeyDown={(e) => {
        if (e.key === 'Enter' || e.key === ' ') {
          e.preventDefault();
          onSelect(app.id);
        }
      }}
      tabIndex={0}
      role="button"
      aria-label={`View details for ${app.name}`}
      className="group bg-[var(--bg-surface)] border border-[var(--border-gold)] hover:border-[var(--accent-gold)] rounded-2xl p-6 flex flex-col justify-between transition-all duration-200 hover:-translate-y-0.5 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-gold)]"
    >
      <div>
        <div className="flex items-start justify-between gap-4">
          <AppIcon src={app.iconUrl} alt={`${app.name} icon`} sizeClass="w-16 h-16" />
          <div className="flex items-center gap-2 shrink-0">
            {app.ratingCount > 0 && (
              <span className="inline-flex items-center gap-1 text-xs font-mono tabular-nums text-[var(--accent-link)]">
                <Star className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                <span>{app.ratingAverage.toFixed(1)}</span>
              </span>
            )}
            <button
              type="button"
              onClick={handleBookmarkClick}
              aria-label={isFavorite ? `Remove ${app.name} from bookmarks` : `Bookmark ${app.name}`}
              aria-pressed={isFavorite}
              className={`p-2 rounded-lg transition-colors cursor-pointer ${
                isFavorite
                  ? 'text-[var(--accent-gold)] bg-[var(--bg-surface-alt)]'
                  : 'text-[var(--text-muted)] hover:text-[var(--accent-gold)] hover:bg-[var(--bg-surface-alt)]'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isFavorite ? 'fill-current' : ''}`} />
            </button>
          </div>
        </div>

        <div className="mt-5">
          <p className="text-xs font-medium text-[var(--accent-link)] tracking-wide">
            {app.category}
            {app.featured ? ' · Featured' : ''}
          </p>
          <h3 className="mt-1.5 text-lg font-semibold text-[var(--text-primary)] group-hover:text-[var(--accent-link)] transition-colors truncate">
            {app.name}
          </h3>
          <button
            type="button"
            onClick={handleDeveloperClick}
            className="mt-0.5 text-xs text-[var(--text-muted)] hover:text-[var(--accent-link)] hover:underline transition-colors cursor-pointer"
          >
            {app.developer}
          </button>
          <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed line-clamp-2">
            {app.summary}
          </p>
        </div>
      </div>

      <div className="mt-6 pt-4 border-t border-[var(--border-subtle)] flex items-center justify-between gap-4">
        <div className="text-xs text-[var(--text-muted)] font-mono tabular-nums truncate">
          <span>v{app.version}</span>
          <span aria-hidden="true"> · </span>
          <span>{formatBytes(app.fileSize)}</span>
          <span aria-hidden="true"> · </span>
          <span>{formatDownloads(app.downloads)}</span>
        </div>

        <button
          type="button"
          onClick={handleDownloadClick}
          disabled={downloading}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-semibold rounded-lg bg-[var(--bg-surface-alt)] text-[var(--accent-link)] border border-[var(--border-gold)] hover:bg-[var(--accent-gold)] hover:text-[var(--accent-gold-text)] hover:border-[var(--accent-gold)] disabled:opacity-60 transition-colors duration-150 whitespace-nowrap shrink-0 cursor-pointer"
        >
          {downloading ? (
            <>
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              <span>{t.catalog.downloading}</span>
            </>
          ) : (
            <>
              <Download className="w-3.5 h-3.5" />
              <span>{t.catalog.getApk}</span>
            </>
          )}
        </button>
      </div>
    </article>
  );
}
