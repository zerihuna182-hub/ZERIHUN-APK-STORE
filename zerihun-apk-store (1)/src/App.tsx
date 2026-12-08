import { useCallback, useEffect, useState } from 'react';
import { X } from 'lucide-react';
import type { AdminSessionStatus, AppRecord } from './types/app';
import { TRANSLATIONS } from './i18n/translations';
import type { LanguageCode } from './i18n/translations';
import { downloadApkBinary, fetchAdminSession, fetchApps } from './lib/api';
import { useFavorites, useUpdateNotifications } from './hooks/useFavorites';
import { Navbar } from './components/Navbar';
import type { RoutePath } from './components/Navbar';
import { StoreUtilityBar } from './components/StoreUtilityBar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { ApplicationsPage } from './pages/ApplicationsPage';
import { AppDetailPage } from './pages/AppDetailPage';
import { DevelopersPage } from './pages/DevelopersPage';
import { SupportPage } from './pages/SupportPage';
import { PrivacyPolicyPage, TermsPage } from './pages/LegalPages';
import { AdminPage } from './pages/AdminPage';

function parseRoute(pathname: string): RoutePath {
  const clean = pathname.replace(/\/+$/, '') || '/';
  if (clean === '/') return { page: 'home' };
  if (clean === '/apps') return { page: 'apps' };
  if (clean.startsWith('/apps/')) {
    const id = decodeURIComponent(clean.slice('/apps/'.length));
    if (id) return { page: 'detail', id };
  }
  if (clean === '/developers') return { page: 'developers' };
  if (clean.startsWith('/developers/')) {
    const slug = decodeURIComponent(clean.slice('/developers/'.length));
    if (slug) return { page: 'developer', slug };
  }
  if (clean === '/support') return { page: 'support' };
  if (clean === '/privacy') return { page: 'privacy' };
  if (clean === '/terms') return { page: 'terms' };
  if (clean === '/admin') return { page: 'admin' };
  return { page: 'home' };
}

export default function App() {
  const [route, setRoute] = useState<RoutePath>(() => parseRoute(window.location.pathname));
  const [apps, setApps] = useState<AppRecord[]>([]);
  const [appsLoading, setAppsLoading] = useState(true);
  const [appsError, setAppsError] = useState<string | null>(null);
  const [session, setSession] = useState<AdminSessionStatus | null>(null);
  const [sessionError, setSessionError] = useState<string | null>(null);

  // Theme & Language state
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try {
      return localStorage.getItem('zerihun_theme') === 'light' ? 'light' : 'dark';
    } catch {
      return 'dark';
    }
  });
  const [language, setLanguage] = useState<LanguageCode>(() => {
    try {
      const saved = localStorage.getItem('zerihun_lang');
      if (saved === 'om' || saved === 'am') return saved;
      return 'en';
    } catch {
      return 'en';
    }
  });

  useEffect(() => {
    if (theme === 'dark') {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
    try {
      localStorage.setItem('zerihun_theme', theme);
    } catch {
      // Ignore storage errors
    }
  }, [theme]);

  const handleChangeLanguage = (lang: LanguageCode) => {
    setLanguage(lang);
    try {
      localStorage.setItem('zerihun_lang', lang);
    } catch {
      // Ignore
    }
  };

  // Catalog filter state
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [sortBy, setSortBy] = useState<'latest' | 'downloads' | 'rating' | 'name'>('latest');
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [savedOnly, setSavedOnly] = useState(false);
  const [minRating, setMinRating] = useState(0);

  // Favorites & Update Alerts
  const { favoriteIds, toggleFavorite, isFavorite } = useFavorites();
  const { updates, markAllSeen } = useUpdateNotifications(apps, favoriteIds);

  // Global download feedback
  const [downloadBanner, setDownloadBanner] = useState<{ type: 'error' | 'info'; text: string } | null>(
    null
  );

  const t = TRANSLATIONS[language];

  const navigate = useCallback((path: string) => {
    if (window.location.pathname !== path) {
      window.history.pushState(null, '', path);
    }
    setRoute(parseRoute(path));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      setRoute(parseRoute(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const loadApps = useCallback(async () => {
    setAppsLoading(true);
    setAppsError(null);
    try {
      const list = await fetchApps();
      setApps(list);
    } catch (err) {
      setAppsError(err instanceof Error ? err.message : 'Unable to load APK catalog.');
    } finally {
      setAppsLoading(false);
    }
  }, []);

  const loadSession = useCallback(async () => {
    setSessionError(null);
    try {
      const status = await fetchAdminSession();
      setSession(status);
    } catch (err) {
      setSessionError(err instanceof Error ? err.message : 'Unable to reach administrator API.');
      setSession({ authenticated: false, setupRequired: false, authSource: 'unclaimed' });
    }
  }, []);

  useEffect(() => {
    loadApps();
    loadSession();
  }, [loadApps, loadSession]);

  const handleDownloadApp = async (app: AppRecord) => {
    setDownloadBanner(null);
    try {
      await downloadApkBinary(app);
      setDownloadBanner({
        type: 'info',
        text: `Downloading ${app.fileName}...`,
      });
      await loadApps();
    } catch (err) {
      setDownloadBanner({
        type: 'error',
        text: err instanceof Error ? err.message : `Failed to download ${app.name}.`,
      });
    }
  };

  const handleHeroSearch = (q: string) => {
    setSearchQuery(q);
    setSelectedCategory('All');
    setSavedOnly(false);
    navigate('/apps');
  };

  const handleOpenSaved = () => {
    setSavedOnly(true);
    setSelectedCategory('All');
    navigate('/apps');
  };

  return (
    <div className="min-h-screen flex flex-col bg-[var(--bg-canvas)] text-[var(--text-primary)]">
      <Navbar
        currentPage={route.page}
        isAdminAuthenticated={Boolean(session?.authenticated)}
        t={t}
        onNavigate={navigate}
      />

      <StoreUtilityBar
        theme={theme}
        onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
        language={language}
        onChangeLanguage={handleChangeLanguage}
        favoritesCount={favoriteIds.length}
        onOpenSaved={handleOpenSaved}
        updates={updates}
        onMarkUpdatesSeen={markAllSeen}
        onSelectApp={(id) => navigate(`/apps/${encodeURIComponent(id)}`)}
        t={t}
      />

      {downloadBanner && (
        <div className="max-w-6xl w-full mx-auto px-6 pt-4">
          <div
            className={`rounded-xl px-4 py-3 text-xs flex items-center justify-between gap-4 border ${
              downloadBanner.type === 'error'
                ? 'bg-red-950/60 border-red-500/40 text-red-200'
                : 'bg-[var(--bg-surface-alt)] border-[var(--border-gold)] text-[var(--accent-link)]'
            }`}
          >
            <span>{downloadBanner.text}</span>
            <button
              type="button"
              onClick={() => setDownloadBanner(null)}
              aria-label="Close message"
              className="opacity-80 hover:opacity-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      <div className="flex-1">
        {route.page === 'home' && (
          <HomePage
            apps={apps}
            loading={appsLoading}
            error={appsError}
            isFavorite={isFavorite}
            onToggleFavorite={toggleFavorite}
            onRetry={loadApps}
            onSelectApp={(id) => navigate(`/apps/${encodeURIComponent(id)}`)}
            onSelectDeveloper={(slug) => navigate(`/developers/${encodeURIComponent(slug)}`)}
            onDownloadApp={handleDownloadApp}
            onSearchSubmit={handleHeroSearch}
            onNavigateApps={(sort) => {
              setSavedOnly(false);
              if (sort) setSortBy(sort);
              navigate('/apps');
            }}
            t={t}
          />
        )}

        {route.page === 'apps' && (
          <ApplicationsPage
            apps={apps}
            loading={appsLoading}
            error={appsError}
            searchQuery={searchQuery}
            selectedCategory={selectedCategory}
            sortBy={sortBy}
            featuredOnly={featuredOnly}
            savedOnly={savedOnly}
            minRating={minRating}
            isFavorite={isFavorite}
            onToggleFavorite={toggleFavorite}
            onSearchChange={setSearchQuery}
            onCategoryChange={setSelectedCategory}
            onSortChange={setSortBy}
            onFeaturedOnlyChange={setFeaturedOnly}
            onSavedOnlyChange={setSavedOnly}
            onMinRatingChange={setMinRating}
            onRetry={loadApps}
            onSelectApp={(id) => navigate(`/apps/${encodeURIComponent(id)}`)}
            onSelectDeveloper={(slug) => navigate(`/developers/${encodeURIComponent(slug)}`)}
            onDownloadApp={handleDownloadApp}
            t={t}
          />
        )}

        {route.page === 'detail' && (
          <AppDetailPage
            appId={route.id}
            initialApp={apps.find((a) => a.id === route.id || a.slug === route.id)}
            isFavorite={isFavorite(route.id)}
            onToggleFavorite={toggleFavorite}
            onSelectDeveloper={(slug) => navigate(`/developers/${encodeURIComponent(slug)}`)}
            onBack={() => navigate('/apps')}
            onRefreshCatalog={loadApps}
            t={t}
          />
        )}

        {(route.page === 'developers' || route.page === 'developer') && (
          <DevelopersPage
            selectedSlug={route.page === 'developer' ? route.slug : undefined}
            isFavorite={isFavorite}
            onToggleFavorite={toggleFavorite}
            onSelectDeveloper={(slug) => navigate(`/developers/${encodeURIComponent(slug)}`)}
            onBackToDirectory={() => navigate('/developers')}
            onSelectApp={(id) => navigate(`/apps/${encodeURIComponent(id)}`)}
            onDownloadApp={handleDownloadApp}
            t={t}
          />
        )}

        {route.page === 'support' && <SupportPage t={t} />}
        {route.page === 'privacy' && <PrivacyPolicyPage />}
        {route.page === 'terms' && <TermsPage />}

        {route.page === 'admin' && (
          <AdminPage
            session={session}
            sessionError={sessionError}
            apps={apps}
            onSessionChange={loadSession}
            onRefreshApps={loadApps}
            onSelectApp={(id) => navigate(`/apps/${encodeURIComponent(id)}`)}
          />
        )}
      </div>

      <Footer t={t} onNavigate={navigate} />
    </div>
  );
}
