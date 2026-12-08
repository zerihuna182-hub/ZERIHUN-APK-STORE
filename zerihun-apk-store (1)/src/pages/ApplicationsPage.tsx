import { Bookmark, Search, Star, X } from 'lucide-react';
import { APP_CATEGORIES } from '../types/app';
import type { AppRecord } from '../types/app';
import type { TranslationBundle } from '../i18n/translations';
import { AppCard } from '../components/AppCard';

interface ApplicationsPageProps {
  apps: AppRecord[];
  loading: boolean;
  error: string | null;
  searchQuery: string;
  selectedCategory: string;
  sortBy: 'latest' | 'downloads' | 'rating' | 'name';
  featuredOnly: boolean;
  savedOnly: boolean;
  minRating: number;
  isFavorite: (id: string) => boolean;
  onToggleFavorite: (id: string) => void;
  onSearchChange: (q: string) => void;
  onCategoryChange: (cat: string) => void;
  onSortChange: (sort: 'latest' | 'downloads' | 'rating' | 'name') => void;
  onFeaturedOnlyChange: (val: boolean) => void;
  onSavedOnlyChange: (val: boolean) => void;
  onMinRatingChange: (val: number) => void;
  onRetry: () => void;
  onSelectApp: (id: string) => void;
  onSelectDeveloper: (slug: string) => void;
  onDownloadApp: (app: AppRecord) => Promise<void>;
  t: TranslationBundle;
}

export function ApplicationsPage({
  apps,
  loading,
  error,
  searchQuery,
  selectedCategory,
  sortBy,
  featuredOnly,
  savedOnly,
  minRating,
  isFavorite,
  onToggleFavorite,
  onSearchChange,
  onCategoryChange,
  onSortChange,
  onFeaturedOnlyChange,
  onSavedOnlyChange,
  onMinRatingChange,
  onRetry,
  onSelectApp,
  onSelectDeveloper,
  onDownloadApp,
  t,
}: ApplicationsPageProps) {
  const queryLower = searchQuery.trim().toLowerCase();

  const categoryCounts = new Map<string, number>();
  for (const app of apps) {
    categoryCounts.set(app.category, (categoryCounts.get(app.category) ?? 0) + 1);
  }

  const filtered = apps
    .filter((app) => {
      if (selectedCategory !== 'All' && app.category !== selectedCategory) return false;
      if (featuredOnly && !app.featured) return false;
      if (savedOnly && !isFavorite(app.id)) return false;
      if (minRating > 0 && app.ratingAverage < minRating) return false;
      if (!queryLower) return true;
      return (
        app.name.toLowerCase().includes(queryLower) ||
        app.packageName.toLowerCase().includes(queryLower) ||
        app.summary.toLowerCase().includes(queryLower) ||
        app.description.toLowerCase().includes(queryLower) ||
        app.developer.toLowerCase().includes(queryLower) ||
        app.category.toLowerCase().includes(queryLower)
      );
    })
    .sort((a, b) => {
      if (sortBy === 'downloads') return b.downloads - a.downloads;
      if (sortBy === 'rating') return b.ratingAverage - a.ratingAverage || b.downloads - a.downloads;
      if (sortBy === 'name') return a.name.localeCompare(b.name);
      return new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime();
    });

  const categories = ['All', ...APP_CATEGORIES];
  const hasActiveFilters =
    Boolean(searchQuery) || selectedCategory !== 'All' || featuredOnly || savedOnly || minRating > 0;

  return (
    <main className="max-w-6xl mx-auto px-6 py-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 pb-8 border-b border-[var(--border-subtle)]">
        <div>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
            {t.catalog.title}
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)]">{t.catalog.subtitle}</p>
        </div>
        <p className="text-xs font-mono text-[var(--text-muted)] tabular-nums">
          {loading
            ? 'Loading catalog...'
            : `${filtered.length} package${filtered.length === 1 ? '' : 's'} shown`}
        </p>
      </div>

      {/* Advanced Search & Filter Bar */}
      <div className="mt-6 flex flex-col lg:flex-row gap-4 items-stretch lg:items-center justify-between">
        <div className="relative flex-1 max-w-lg">
          <Search
            className="w-4 h-4 text-[var(--text-muted)] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            placeholder={t.catalog.filterPlaceholder}
            aria-label={t.catalog.filterPlaceholder}
            className="w-full h-11 pl-10 pr-10 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-gold)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => onSearchChange('')}
              aria-label="Clear search"
              className="absolute right-3 top-1/2 -translate-y-1/2 text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            type="button"
            onClick={() => onSavedOnlyChange(!savedOnly)}
            aria-pressed={savedOnly}
            className={`h-11 px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 border transition-colors whitespace-nowrap cursor-pointer ${
              savedOnly
                ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-text)] border-[var(--accent-gold)] font-semibold'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-gold)]'
            }`}
          >
            <Bookmark className="w-3.5 h-3.5" />
            <span>{t.catalog.savedOnly}</span>
          </button>

          <button
            type="button"
            onClick={() => onFeaturedOnlyChange(!featuredOnly)}
            aria-pressed={featuredOnly}
            className={`h-11 px-3.5 rounded-xl text-xs font-medium inline-flex items-center gap-1.5 border transition-colors whitespace-nowrap cursor-pointer ${
              featuredOnly
                ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-text)] border-[var(--accent-gold)] font-semibold'
                : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border-[var(--border-subtle)] hover:border-[var(--border-gold)]'
            }`}
          >
            <Star className="w-3.5 h-3.5" />
            <span>{t.catalog.featuredOnly}</span>
          </button>

          <select
            value={minRating}
            onChange={(e) => onMinRatingChange(Number(e.target.value))}
            aria-label="Filter by minimum rating"
            className="h-11 px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-gold)] text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)] cursor-pointer"
          >
            <option value={0}>{t.catalog.minRatingAll}</option>
            <option value={4}>{t.catalog.minRating4}</option>
          </select>

          <select
            id="catalog-sort"
            value={sortBy}
            onChange={(e) => onSortChange(e.target.value as 'latest' | 'downloads' | 'rating' | 'name')}
            aria-label="Sort applications"
            className="h-11 px-3.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-gold)] text-xs font-medium text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)] cursor-pointer"
          >
            <option value="latest">{t.catalog.sortLatest}</option>
            <option value="downloads">{t.catalog.sortDownloads}</option>
            <option value="rating">{t.catalog.sortRating}</option>
            <option value="name">{t.catalog.sortName}</option>
          </select>
        </div>
      </div>

      {/* Category Filter Tabs */}
      <div
        className="mt-5 flex items-center gap-2 overflow-x-auto pb-2"
        role="tablist"
        aria-label="Application categories"
      >
        {categories.map((cat) => {
          const active = selectedCategory === cat;
          const count = cat === 'All' ? apps.length : categoryCounts.get(cat) ?? 0;
          return (
            <button
              key={cat}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => onCategoryChange(cat)}
              className={`px-3.5 py-2 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                active
                  ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-text)] font-semibold'
                  : 'bg-[var(--bg-surface)] text-[var(--text-secondary)] border border-[var(--border-subtle)] hover:border-[var(--border-gold)] hover:text-[var(--text-primary)]'
              }`}
            >
              {cat === 'All' ? t.catalog.allCategories : cat}{' '}
              <span className="font-mono tabular-nums opacity-75">({count})</span>
            </button>
          );
        })}
      </div>

      {error && (
        <div className="mt-6 rounded-xl bg-red-950/60 border border-red-500/40 px-5 py-4 flex items-center justify-between gap-4">
          <p className="text-sm text-red-200">{error}</p>
          <button
            type="button"
            onClick={onRetry}
            className="px-4 py-1.5 rounded-lg bg-red-500/20 text-red-100 text-xs font-semibold hover:bg-red-500/30 transition-colors cursor-pointer"
          >
            Retry
          </button>
        </div>
      )}

      {/* Results Grid */}
      <div className="mt-8">
        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2, 3, 4, 5].map((idx) => (
              <div
                key={idx}
                className="h-64 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] p-6 animate-pulse"
              />
            ))}
          </div>
        ) : filtered.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((app) => (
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
            <p className="text-base font-medium text-[var(--text-primary)]">{t.catalog.emptyTitle}</p>
            <p className="mt-2 text-sm text-[var(--text-secondary)]">{t.catalog.emptySubtitle}</p>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => {
                  onSearchChange('');
                  onCategoryChange('All');
                  onFeaturedOnlyChange(false);
                  onSavedOnlyChange(false);
                  onMinRatingChange(0);
                }}
                className="mt-5 px-5 py-2.5 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-text)] text-xs font-semibold hover:bg-[var(--accent-gold-hover)] transition-colors cursor-pointer"
              >
                {t.catalog.resetFilters}
              </button>
            )}
          </div>
        )}
      </div>
    </main>
  );
}
