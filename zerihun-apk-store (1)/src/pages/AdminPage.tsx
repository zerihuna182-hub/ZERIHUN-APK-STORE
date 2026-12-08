import { useEffect, useRef, useState } from 'react';
import {
  BarChart3,
  Check,
  Edit3,
  Flag,
  KeyRound,
  LogOut,
  Plus,
  Search,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { APP_CATEGORIES } from '../types/app';
import type { AdminSessionStatus, AdminStatsResponse, AppCategory, AppRecord } from '../types/app';
import {
  bootstrapAdminPassword,
  deleteAdminApp,
  fetchAdminStats,
  loginAdmin,
  logoutAdmin,
  updateAdminReportStatus,
  uploadAdminAppWithProgress,
} from '../lib/api';
import { formatBytes, formatDate, formatDownloads } from '../lib/format';
import { AppIcon } from '../components/AppIcon';

interface AdminPageProps {
  session: AdminSessionStatus | null;
  sessionError?: string | null;
  apps: AppRecord[];
  onSessionChange: () => Promise<void>;
  onRefreshApps: () => Promise<void>;
  onSelectApp: (id: string) => void;
}

const MAX_APK_BYTES = 250 * 1024 * 1024;
const MAX_ICON_BYTES = 5 * 1024 * 1024;

export function AdminPage({
  session,
  sessionError,
  apps,
  onSessionChange,
  onRefreshApps,
  onSelectApp,
}: AdminPageProps) {
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [authSubmitting, setAuthSubmitting] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<'catalog' | 'analytics' | 'reports'>('catalog');
  const [stats, setStats] = useState<AdminStatsResponse | null>(null);
  const [statsLoading, setStatsLoading] = useState(false);
  const [statsError, setStatsError] = useState<string | null>(null);
  const [tableFilter, setTableFilter] = useState('');

  const [formMode, setFormMode] = useState<'closed' | 'create' | 'edit'>('closed');
  const [editingApp, setEditingApp] = useState<AppRecord | null>(null);
  const [name, setName] = useState('');
  const [packageName, setPackageName] = useState('');
  const [version, setVersion] = useState('');
  const [category, setCategory] = useState<AppCategory>('Utilities');
  const [developer, setDeveloper] = useState('');
  const [minAndroid, setMinAndroid] = useState('Android 9.0+');
  const [featured, setFeatured] = useState(false);
  const [summary, setSummary] = useState('');
  const [description, setDescription] = useState('');
  const [releaseNotes, setReleaseNotes] = useState('');
  const [apkFile, setApkFile] = useState<File | null>(null);
  const [iconFile, setIconFile] = useState<File | null>(null);
  const [iconPreview, setIconPreview] = useState<string | null>(null);
  const [screenshotFiles, setScreenshotFiles] = useState<File[]>([]);
  const [uploadProgress, setUploadProgress] = useState<number | null>(null);
  const [formSubmitting, setFormSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [bannerMessage, setBannerMessage] = useState<string | null>(null);

  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const apkInputRef = useRef<HTMLInputElement>(null);
  const iconInputRef = useRef<HTMLInputElement>(null);
  const screenshotsInputRef = useRef<HTMLInputElement>(null);

  const loadStats = async () => {
    if (!session?.authenticated) return;
    setStatsLoading(true);
    setStatsError(null);
    try {
      const data = await fetchAdminStats();
      setStats(data);
    } catch (err) {
      setStatsError(err instanceof Error ? err.message : 'Unable to load store statistics.');
    } finally {
      setStatsLoading(false);
    }
  };

  useEffect(() => {
    if (session?.authenticated) {
      loadStats();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [session?.authenticated, apps.length]);

  const handleSetupSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (password.length < 8) {
      setAuthError('Password must be at least 8 characters long.');
      return;
    }
    if (password !== confirmPassword) {
      setAuthError('Passwords do not match.');
      return;
    }
    setAuthSubmitting(true);
    try {
      await bootstrapAdminPassword(password);
      setPassword('');
      setConfirmPassword('');
      await onSessionChange();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Failed to initialize password.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    if (!password) {
      setAuthError('Please enter your administrator password.');
      return;
    }
    setAuthSubmitting(true);
    try {
      await loginAdmin(password);
      setPassword('');
      await onSessionChange();
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Authentication failed.');
    } finally {
      setAuthSubmitting(false);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutAdmin();
      setStats(null);
      await onSessionChange();
    } catch {
      // Ignore
    }
  };

  const resetForm = () => {
    setFormMode('closed');
    setEditingApp(null);
    setName('');
    setPackageName('');
    setVersion('');
    setCategory('Utilities');
    setDeveloper('');
    setMinAndroid('Android 9.0+');
    setFeatured(false);
    setSummary('');
    setDescription('');
    setReleaseNotes('');
    setApkFile(null);
    setIconFile(null);
    setScreenshotFiles([]);
    if (iconPreview && iconPreview.startsWith('blob:')) {
      URL.revokeObjectURL(iconPreview);
    }
    setIconPreview(null);
    setUploadProgress(null);
    setFormError(null);
    if (apkInputRef.current) apkInputRef.current.value = '';
    if (iconInputRef.current) iconInputRef.current.value = '';
    if (screenshotsInputRef.current) screenshotsInputRef.current.value = '';
  };

  const openCreateForm = () => {
    resetForm();
    setFormMode('create');
    setActiveTab('catalog');
  };

  const openEditForm = (app: AppRecord) => {
    resetForm();
    setFormMode('edit');
    setActiveTab('catalog');
    setEditingApp(app);
    setName(app.name);
    setPackageName(app.packageName);
    setVersion(app.version);
    setCategory(app.category);
    setDeveloper(app.developer);
    setMinAndroid(app.minAndroid);
    setFeatured(app.featured);
    setSummary(app.summary);
    setDescription(app.description);
    setReleaseNotes(app.releaseNotes);
    setIconPreview(app.iconUrl);
  };

  const handleApkSelect = (file: File | null) => {
    setFormError(null);
    if (!file) {
      setApkFile(null);
      return;
    }
    if (!file.name.toLowerCase().endsWith('.apk')) {
      setFormError('Invalid file extension. Please choose a valid .apk Android package.');
      setApkFile(null);
      if (apkInputRef.current) apkInputRef.current.value = '';
      return;
    }
    if (file.size === 0 || file.size > MAX_APK_BYTES) {
      setFormError('APK file size must be between 1 byte and 250 MB.');
      setApkFile(null);
      if (apkInputRef.current) apkInputRef.current.value = '';
      return;
    }
    setApkFile(file);
  };

  const handleIconSelect = (file: File | null) => {
    setFormError(null);
    if (!file) {
      setIconFile(null);
      return;
    }
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setFormError('App icon must be a PNG, JPEG, or WEBP image.');
      return;
    }
    if (file.size > MAX_ICON_BYTES) {
      setFormError('App icon file size must be under 5 MB.');
      return;
    }
    if (iconPreview && iconPreview.startsWith('blob:')) {
      URL.revokeObjectURL(iconPreview);
    }
    setIconFile(file);
    setIconPreview(URL.createObjectURL(file));
  };

  const handleScreenshotsSelect = (files: FileList | null) => {
    setFormError(null);
    if (!files || files.length === 0) {
      setScreenshotFiles([]);
      return;
    }
    const valid: File[] = [];
    for (let i = 0; i < Math.min(6, files.length); i++) {
      const f = files[i];
      if (['image/png', 'image/jpeg', 'image/webp'].includes(f.type) && f.size <= MAX_ICON_BYTES) {
        valid.push(f);
      }
    }
    if (valid.length === 0) {
      setFormError('Screenshots must be PNG, JPEG, or WEBP images under 5 MB each.');
      return;
    }
    setScreenshotFiles(valid);
  };

  const handleFormSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);

    if (formMode === 'create' && !apkFile) {
      setFormError('Please select an Android .apk file to upload.');
      return;
    }
    if (!name.trim() || !packageName.trim() || !version.trim() || !summary.trim()) {
      setFormError('Application name, package ID, version, and summary are required.');
      return;
    }

    const fd = new FormData();
    fd.append('name', name.trim());
    fd.append('packageName', packageName.trim());
    fd.append('version', version.trim());
    fd.append('category', category);
    fd.append('developer', developer.trim() || 'Zerihun Verified Publisher');
    fd.append('minAndroid', minAndroid.trim() || 'Android 9.0+');
    fd.append('featured', String(featured));
    fd.append('summary', summary.trim());
    fd.append('description', description.trim() || summary.trim());
    fd.append('releaseNotes', releaseNotes.trim() || `Release v${version.trim()}`);
    if (apkFile) fd.append('apk', apkFile);
    if (iconFile) fd.append('icon', iconFile);
    for (const shot of screenshotFiles) {
      fd.append('screenshots', shot);
    }

    setFormSubmitting(true);
    setUploadProgress(0);
    try {
      if (formMode === 'create') {
        const created = await uploadAdminAppWithProgress('POST', '/api/admin/apps', fd, setUploadProgress);
        setBannerMessage(`Published "${created.name}" v${created.version} to the marketplace.`);
      } else if (formMode === 'edit' && editingApp) {
        const updated = await uploadAdminAppWithProgress(
          'PUT',
          `/api/admin/apps/${encodeURIComponent(editingApp.id)}`,
          fd,
          setUploadProgress
        );
        setBannerMessage(`Updated "${updated.name}" to v${updated.version}.`);
      }
      resetForm();
      await onRefreshApps();
      await loadStats();
    } catch (err) {
      setFormError(err instanceof Error ? err.message : 'Failed to save application.');
    } finally {
      setFormSubmitting(false);
      setUploadProgress(null);
    }
  };

  const handleDeleteApp = async (app: AppRecord) => {
    setDeletingId(app.id);
    try {
      await deleteAdminApp(app.id);
      setConfirmDeleteId(null);
      setBannerMessage(`Removed "${app.name}" and deleted its stored APK binary.`);
      await onRefreshApps();
      await loadStats();
    } catch (err) {
      setStatsError(err instanceof Error ? err.message : 'Failed to delete application.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleReportStatus = async (reportId: string, status: 'open' | 'resolved' | 'dismissed') => {
    try {
      await updateAdminReportStatus(reportId, status);
      await loadStats();
    } catch (err) {
      setStatsError(err instanceof Error ? err.message : 'Failed to update report status.');
    }
  };

  if (!session) {
    return (
      <main className="max-w-md mx-auto px-6 py-20">
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-gold)] p-8 text-center">
          <p className="text-sm text-[var(--text-secondary)]">Verifying administrator session...</p>
        </div>
      </main>
    );
  }

  if (!session.authenticated) {
    return (
      <main className="max-w-md mx-auto px-6 py-16">
        <div className="bg-[var(--bg-surface)] border border-[var(--border-gold)] rounded-2xl p-8">
          <div className="w-11 h-11 rounded-xl bg-[var(--bg-surface-alt)] border border-[var(--border-gold)] flex items-center justify-center text-[var(--accent-gold)]">
            <KeyRound className="w-5 h-5" />
          </div>

          <h1 className="mt-5 font-display text-2xl font-bold text-[var(--text-primary)]">
            {session.setupRequired ? 'Claim Administrator Access' : 'Administrator Sign In'}
          </h1>
          <p className="mt-2 text-sm text-[var(--text-secondary)] leading-relaxed">
            {session.setupRequired
              ? 'No administrator password is configured yet. Create a strong password (minimum 8 characters) to lock and manage the store.'
              : 'Sign in with your administrator password to upload APK packages, edit releases, and inspect download analytics.'}
          </p>

          {sessionError && (
            <div className="mt-5 rounded-xl bg-amber-950/60 border border-amber-500/40 px-4 py-3 text-xs text-amber-200">
              {sessionError}
            </div>
          )}

          {authError && (
            <div className="mt-5 rounded-xl bg-red-950/60 border border-red-500/40 px-4 py-3 text-xs text-red-200">
              {authError}
            </div>
          )}

          <form
            onSubmit={session.setupRequired ? handleSetupSubmit : handleLoginSubmit}
            className="mt-6 space-y-4"
          >
            <div>
              <label
                htmlFor="admin-password"
                className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
              >
                {session.setupRequired ? 'New Administrator Password' : 'Administrator Password'}
              </label>
              <input
                id="admin-password"
                type="password"
                autoComplete={session.setupRequired ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter password"
                required
                className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-gold)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
              />
            </div>

            {session.setupRequired && (
              <div>
                <label
                  htmlFor="admin-password-confirm"
                  className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5"
                >
                  Confirm Password
                </label>
                <input
                  id="admin-password-confirm"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  required
                  className="w-full h-11 px-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-gold)] text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={authSubmitting}
              className="w-full h-11 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-text)] text-sm font-semibold hover:bg-[var(--accent-gold-hover)] disabled:opacity-60 transition-colors cursor-pointer"
            >
              {authSubmitting
                ? 'Verifying...'
                : session.setupRequired
                ? 'Set Password & Enter Console'
                : 'Sign In to Console'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  const filteredApps = apps.filter((a) => {
    const q = tableFilter.trim().toLowerCase();
    if (!q) return true;
    return (
      a.name.toLowerCase().includes(q) ||
      a.packageName.toLowerCase().includes(q) ||
      a.category.toLowerCase().includes(q)
    );
  });

  const maxDaily = Math.max(1, ...(stats?.dailyDownloads.map((d) => d.downloads) ?? [1]));

  return (
    <main className="max-w-6xl mx-auto px-6 py-10 space-y-8">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[var(--border-subtle)]">
        <div>
          <h1 className="font-display text-3xl font-bold text-[var(--text-primary)]">
            Administrator Console
          </h1>
          <p className="mt-1 text-sm text-[var(--text-secondary)]">
            Upload new Android APK builds, inspect analytics, and moderate user reports.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={openCreateForm}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-text)] text-xs font-semibold hover:bg-[var(--accent-gold-hover)] transition-colors whitespace-nowrap cursor-pointer"
          >
            <Plus className="w-4 h-4" />
            <span>Upload New APK</span>
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] text-[var(--text-secondary)] text-xs font-medium hover:border-[var(--border-gold)] hover:text-[var(--text-primary)] transition-colors whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>Sign Out</span>
          </button>
        </div>
      </div>

      {bannerMessage && (
        <div className="rounded-xl bg-emerald-950/60 border border-emerald-500/40 px-5 py-3.5 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 text-sm text-emerald-200">
            <Check className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>{bannerMessage}</span>
          </div>
          <button
            type="button"
            onClick={() => setBannerMessage(null)}
            aria-label="Dismiss notification"
            className="text-emerald-300 hover:text-white cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {statsError && (
        <div className="rounded-xl bg-red-950/60 border border-red-500/40 px-5 py-3.5 text-sm text-red-200">
          {statsError}
        </div>
      )}

      {/* KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-5 bg-[var(--bg-surface)] border border-[var(--border-gold)] rounded-2xl divide-y lg:divide-y-0 lg:divide-x divide-[var(--border-subtle)]">
        <div className="px-6 py-5">
          <p className="text-xs text-[var(--text-muted)]">Applications</p>
          <p className="mt-1.5 text-2xl font-semibold text-[var(--text-primary)] font-mono tabular-nums">
            {statsLoading && !stats ? '—' : stats?.totalApps ?? apps.length}
          </p>
        </div>
        <div className="px-6 py-5">
          <p className="text-xs text-[var(--text-muted)]">Total Downloads</p>
          <p className="mt-1.5 text-2xl font-semibold text-[var(--accent-gold)] font-mono tabular-nums">
            {statsLoading && !stats ? '—' : formatDownloads(stats?.totalDownloads ?? 0)}
          </p>
        </div>
        <div className="px-6 py-5">
          <p className="text-xs text-[var(--text-muted)]">Stored Volume</p>
          <p className="mt-1.5 text-2xl font-semibold text-[var(--text-primary)] font-mono tabular-nums">
            {statsLoading && !stats ? '—' : formatBytes(stats?.totalStorageBytes ?? 0)}
          </p>
        </div>
        <div className="px-6 py-5">
          <p className="text-xs text-[var(--text-muted)]">User Reviews</p>
          <p className="mt-1.5 text-2xl font-semibold text-[var(--text-primary)] font-mono tabular-nums">
            {statsLoading && !stats ? '—' : stats?.totalReviews ?? 0}
          </p>
        </div>
        <div className="px-6 py-5">
          <p className="text-xs text-[var(--text-muted)]">Open Reports</p>
          <p className="mt-1.5 text-2xl font-semibold text-[var(--text-primary)] font-mono tabular-nums">
            {statsLoading && !stats ? '—' : stats?.openReportsCount ?? 0}
          </p>
        </div>
      </section>

      {/* Admin Sub-Navigation Tabs */}
      <div className="flex items-center gap-2 border-b border-[var(--border-subtle)] pb-3">
        <button
          type="button"
          onClick={() => setActiveTab('catalog')}
          className={`px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === 'catalog'
              ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-text)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
          }`}
        >
          Catalog Management ({apps.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('analytics')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === 'analytics'
              ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-text)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
          }`}
        >
          <BarChart3 className="w-3.5 h-3.5" />
          <span>Analytics Dashboard</span>
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('reports')}
          className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
            activeTab === 'reports'
              ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-text)]'
              : 'text-[var(--text-secondary)] hover:bg-[var(--bg-surface)]'
          }`}
        >
          <Flag className="w-3.5 h-3.5" />
          <span>Reports ({stats?.openReportsCount ?? 0})</span>
        </button>
      </div>

      {/* Upload / Edit Form Panel */}
      {formMode !== 'closed' && (
        <section className="bg-[var(--bg-surface)] border border-[var(--border-gold)] rounded-2xl p-6 sm:p-8">
          <div className="flex items-center justify-between gap-4 pb-5 border-b border-[var(--border-subtle)]">
            <div>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                {formMode === 'create'
                  ? 'Upload New Android APK'
                  : `Edit & Update: ${editingApp?.name}`}
              </h2>
              <p className="mt-1 text-xs text-[var(--text-secondary)]">
                {formMode === 'create'
                  ? 'Select a valid .apk package and complete application metadata.'
                  : 'Update details, replace icon/screenshots, or upload a newer .apk build while keeping download counts.'}
              </p>
            </div>
            <button
              type="button"
              onClick={resetForm}
              className="p-2 rounded-lg text-[var(--text-secondary)] hover:text-[var(--text-primary)] hover:bg-[var(--bg-surface-alt)] cursor-pointer"
              aria-label="Close form"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {formError && (
            <div className="mt-5 rounded-xl bg-red-950/60 border border-red-500/40 px-4 py-3 text-xs text-red-200">
              {formError}
            </div>
          )}

          <form onSubmit={handleFormSubmit} className="mt-6 space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
                  {formMode === 'create' ? 'APK Package File (.apk) *' : 'Replace APK Binary (Optional)'}
                </label>
                <div className="rounded-xl bg-[var(--bg-input)] border border-dashed border-[var(--border-gold)] p-4">
                  <input
                    ref={apkInputRef}
                    type="file"
                    accept=".apk,application/vnd.android.package-archive"
                    onChange={(e) => handleApkSelect(e.target.files?.[0] ?? null)}
                    className="block w-full text-xs text-[var(--text-secondary)] file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[var(--bg-surface-alt)] file:text-[var(--accent-link)] cursor-pointer"
                  />
                  <p className="mt-2 text-xs text-[var(--text-muted)] font-mono truncate">
                    {apkFile
                      ? `${apkFile.name} (${formatBytes(apkFile.size)})`
                      : editingApp
                      ? `Current: ${editingApp.fileName}`
                      : 'Max 250 MB · Valid .apk'}
                  </p>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
                  Application Icon
                </label>
                <div className="rounded-xl bg-[var(--bg-input)] border border-dashed border-[var(--border-subtle)] p-4 flex items-center gap-3">
                  <AppIcon src={iconPreview || ''} alt="App icon preview" sizeClass="w-12 h-12" />
                  <div className="min-w-0 flex-1">
                    <input
                      ref={iconInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={(e) => handleIconSelect(e.target.files?.[0] ?? null)}
                      className="block w-full text-xs text-[var(--text-secondary)] file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[var(--bg-surface-alt)] file:text-[var(--accent-link)] cursor-pointer"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-2">
                  Screenshots (Up to 6)
                </label>
                <div className="rounded-xl bg-[var(--bg-input)] border border-dashed border-[var(--border-subtle)] p-4">
                  <input
                    ref={screenshotsInputRef}
                    type="file"
                    multiple
                    accept="image/png,image/jpeg,image/webp"
                    onChange={(e) => handleScreenshotsSelect(e.target.files)}
                    className="block w-full text-xs text-[var(--text-secondary)] file:mr-2 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-[var(--bg-surface-alt)] file:text-[var(--accent-link)] cursor-pointer"
                  />
                  <p className="mt-2 text-xs text-[var(--text-muted)] font-mono">
                    {screenshotFiles.length > 0
                      ? `${screenshotFiles.length} screenshot(s) selected`
                      : editingApp
                      ? `${editingApp.screenshots?.length ?? 0} existing screenshot(s)`
                      : 'PNG, JPG, WEBP'}
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Application Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Android Package ID *
                </label>
                <input
                  type="text"
                  required
                  value={packageName}
                  onChange={(e) => setPackageName(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm font-mono text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Version *
                </label>
                <input
                  type="text"
                  required
                  value={version}
                  onChange={(e) => setVersion(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm font-mono text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Category
                </label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as AppCategory)}
                  className="w-full h-10 px-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
                >
                  {APP_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Developer
                </label>
                <input
                  type="text"
                  value={developer}
                  onChange={(e) => setDeveloper(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Minimum Android
                </label>
                <input
                  type="text"
                  value={minAndroid}
                  onChange={(e) => setMinAndroid(e.target.value)}
                  className="w-full h-10 px-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                Short Summary *
              </label>
              <input
                type="text"
                required
                maxLength={180}
                value={summary}
                onChange={(e) => setSummary(e.target.value)}
                className="w-full h-10 px-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Full Description
                </label>
                <textarea
                  rows={4}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1.5">
                  Release Notes
                </label>
                <textarea
                  rows={4}
                  value={releaseNotes}
                  onChange={(e) => setReleaseNotes(e.target.value)}
                  className="w-full p-3.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2.5 text-sm text-[var(--text-secondary)] cursor-pointer">
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
                className="w-4 h-4 accent-[#d4af37] rounded cursor-pointer"
              />
              <span>Feature this application on the store home page</span>
            </label>

            {formSubmitting && uploadProgress !== null && (
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs text-[var(--accent-gold)] font-mono tabular-nums">
                  <span>Uploading package to store backend...</span>
                  <span>{uploadProgress}%</span>
                </div>
                <div className="h-2 w-full rounded-full bg-[var(--bg-input)] overflow-hidden border border-[var(--border-subtle)]">
                  <div
                    className="h-full bg-[var(--accent-gold)] transition-all duration-150"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={resetForm}
                disabled={formSubmitting}
                className="px-4 py-2.5 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={formSubmitting}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-text)] text-xs font-semibold hover:bg-[var(--accent-gold-hover)] disabled:opacity-60 transition-colors cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>
                  {formSubmitting
                    ? 'Saving...'
                    : formMode === 'create'
                    ? 'Publish APK Release'
                    : 'Save Changes'}
                </span>
              </button>
            </div>
          </form>
        </section>
      )}

      {/* TAB 1: Catalog Table */}
      {activeTab === 'catalog' && (
        <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl overflow-hidden">
          <div className="p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)]">
            <div>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                Published APK Catalog
              </h2>
              <p className="text-xs text-[var(--text-muted)] mt-0.5">
                Changes made here reflect immediately on the public store and mobile app.
              </p>
            </div>
            <div className="relative w-full sm:w-72">
              <Search
                className="w-4 h-4 text-[var(--text-muted)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
                aria-hidden="true"
              />
              <input
                type="search"
                value={tableFilter}
                onChange={(e) => setTableFilter(e.target.value)}
                placeholder="Search catalog..."
                aria-label="Filter managed applications"
                className="w-full h-10 pl-9 pr-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-xs text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-gold)]"
              />
            </div>
          </div>

          {filteredApps.length === 0 ? (
            <div className="p-10 text-center">
              <p className="text-sm text-[var(--text-secondary)]">No applications match your filter.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[var(--border-subtle)] text-xs font-medium text-[var(--text-muted)]">
                    <th className="py-3.5 px-6">Application</th>
                    <th className="py-3.5 px-4">Version</th>
                    <th className="py-3.5 px-4">Category</th>
                    <th className="py-3.5 px-4 text-right">Size</th>
                    <th className="py-3.5 px-4 text-right">Downloads</th>
                    <th className="py-3.5 px-4">Updated</th>
                    <th className="py-3.5 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-subtle)] text-sm">
                  {filteredApps.map((app) => (
                    <tr key={app.id} className="hover:bg-[var(--bg-surface-alt)]/40 transition-colors">
                      <td className="py-3.5 px-6">
                        <div className="flex items-center gap-3 min-w-[200px]">
                          <AppIcon src={app.iconUrl} alt={app.name} sizeClass="w-10 h-10" />
                          <div className="min-w-0">
                            <button
                              type="button"
                              onClick={() => onSelectApp(app.id)}
                              className="font-medium text-[var(--text-primary)] hover:text-[var(--accent-link)] truncate block text-left cursor-pointer"
                            >
                              {app.name}
                            </button>
                            <p className="text-xs font-mono text-[var(--text-muted)] truncate">
                              {app.packageName}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-mono text-xs text-[var(--accent-link)] tabular-nums whitespace-nowrap">
                        v{app.version}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[var(--text-secondary)] whitespace-nowrap">
                        {app.category}
                        {app.featured ? ' · Featured' : ''}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-[var(--text-secondary)] tabular-nums whitespace-nowrap">
                        {formatBytes(app.fileSize)}
                      </td>
                      <td className="py-3.5 px-4 text-right font-mono text-xs text-[var(--accent-gold)] tabular-nums whitespace-nowrap">
                        {formatDownloads(app.downloads)}
                      </td>
                      <td className="py-3.5 px-4 text-xs text-[var(--text-muted)] whitespace-nowrap">
                        {formatDate(app.updatedAt)}
                      </td>
                      <td className="py-3.5 px-6 text-right whitespace-nowrap">
                        {confirmDeleteId === app.id ? (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleDeleteApp(app)}
                              disabled={deletingId === app.id}
                              className="px-3 py-1.5 rounded-lg bg-red-600 text-white text-xs font-semibold hover:bg-red-500 transition-colors cursor-pointer"
                            >
                              {deletingId === app.id ? 'Deleting...' : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(null)}
                              className="px-2.5 py-1.5 rounded-lg bg-[var(--bg-surface-alt)] text-xs text-[var(--text-primary)] cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="inline-flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => openEditForm(app)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[var(--bg-surface-alt)] text-[var(--accent-link)] text-xs font-medium cursor-pointer"
                            >
                              <Edit3 className="w-3.5 h-3.5" />
                              <span>Edit / Update</span>
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteId(app.id)}
                              aria-label={`Delete ${app.name}`}
                              className="p-1.5 rounded-lg text-[var(--text-muted)] hover:text-red-400 transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      )}

      {/* TAB 2: Advanced Analytics Dashboard */}
      {activeTab === 'analytics' && stats && (
        <div className="space-y-6">
          {/* 14-Day Download Velocity Chart */}
          <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 sm:p-8">
            <div className="flex items-center justify-between gap-4 mb-6">
              <div>
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  14-Day Download Velocity
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-0.5">
                  Daily APK binary deliveries across the marketplace
                </p>
              </div>
              <span className="font-mono text-xs text-[var(--accent-gold)] tabular-nums">
                Average Rating: {stats.averageStoreRating > 0 ? `${stats.averageStoreRating} ★` : '—'}
              </span>
            </div>

            <div className="grid grid-cols-14 gap-2 items-end h-44 pt-4 border-b border-[var(--border-subtle)]">
              {stats.dailyDownloads.map((day) => {
                const heightPct = Math.max(6, Math.round((day.downloads / maxDaily) * 100));
                return (
                  <div key={day.date} className="flex flex-col items-center justify-end h-full gap-1.5 group">
                    <span className="text-[10px] font-mono text-[var(--text-muted)] tabular-nums opacity-0 group-hover:opacity-100 transition-opacity">
                      {day.downloads}
                    </span>
                    <div
                      className="w-full rounded-t-md bg-[var(--accent-gold)]/85 hover:bg-[var(--accent-gold)] transition-all"
                      style={{ height: `${heightPct}%` }}
                      title={`${day.date}: ${day.downloads} downloads`}
                    />
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex items-center justify-between text-[11px] font-mono text-[var(--text-muted)]">
              <span>{stats.dailyDownloads[0]?.date}</span>
              <span>{stats.dailyDownloads[stats.dailyDownloads.length - 1]?.date}</span>
            </div>
          </section>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Category Distribution */}
            <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Downloads by Category
              </h3>
              <ul className="space-y-3">
                {Object.entries(stats.categories)
                  .sort((a, b) => b[1].downloads - a[1].downloads)
                  .map(([cat, info]) => {
                    const pct =
                      stats.totalDownloads > 0
                        ? Math.round((info.downloads / stats.totalDownloads) * 100)
                        : 0;
                    return (
                      <li key={cat} className="space-y-1">
                        <div className="flex items-center justify-between text-xs">
                          <span className="font-medium text-[var(--text-primary)]">
                            {cat} ({info.count})
                          </span>
                          <span className="font-mono text-[var(--accent-gold)] tabular-nums">
                            {formatDownloads(info.downloads)} ({pct}%)
                          </span>
                        </div>
                        <div className="h-2 rounded-full bg-[var(--bg-input)] overflow-hidden">
                          <div
                            className="h-full bg-[var(--accent-gold)]"
                            style={{ width: `${Math.max(4, pct)}%` }}
                          />
                        </div>
                      </li>
                    );
                  })}
              </ul>
            </section>

            {/* Top Applications */}
            <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 space-y-4">
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Top Performing Packages
              </h3>
              <ul className="divide-y divide-[var(--border-subtle)]">
                {stats.topApps.map((app, index) => (
                  <li key={app.id} className="py-3 flex items-center justify-between gap-4">
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono text-xs text-[var(--text-muted)] w-5">
                        0{index + 1}.
                      </span>
                      <div className="min-w-0">
                        <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                          {app.name}
                        </p>
                        <p className="text-xs text-[var(--text-muted)] font-mono">
                          v{app.version} · {app.ratingAverage > 0 ? `${app.ratingAverage} ★` : 'No ratings'}
                        </p>
                      </div>
                    </div>
                    <span className="font-mono text-xs font-semibold text-[var(--accent-gold)] tabular-nums shrink-0">
                      {formatDownloads(app.downloads)}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>
      )}

      {/* TAB 3: User Reports Moderation */}
      {activeTab === 'reports' && (
        <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-6 sm:p-8 space-y-4">
          <div>
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
              Submitted Application Reports
            </h2>
            <p className="text-xs text-[var(--text-muted)] mt-0.5">
              Review flagged packages, broken links, or policy notices submitted by users.
            </p>
          </div>

          {!stats || stats.reports.length === 0 ? (
            <p className="text-sm text-[var(--text-secondary)] py-6 text-center">
              No reports have been submitted.
            </p>
          ) : (
            <ul className="divide-y divide-[var(--border-subtle)]">
              {stats.reports.map((rep) => (
                <li key={rep.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-semibold text-[var(--text-primary)]">{rep.appName}</span>
                      <span className="text-[var(--text-muted)]">·</span>
                      <span className="text-[var(--accent-link)] font-medium">{rep.reason}</span>
                      <span className="text-[var(--text-muted)]">·</span>
                      <span className="font-mono uppercase text-[11px] text-[var(--text-muted)]">
                        {rep.status}
                      </span>
                    </div>
                    <p className="text-sm text-[var(--text-secondary)]">{rep.details}</p>
                    <p className="text-xs text-[var(--text-muted)]">
                      {formatDate(rep.createdAt)}
                      {rep.reporterEmail ? ` · Contact: ${rep.reporterEmail}` : ''}
                    </p>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    {rep.status !== 'resolved' && (
                      <button
                        type="button"
                        onClick={() => handleReportStatus(rep.id, 'resolved')}
                        className="px-3 py-1.5 rounded-lg bg-emerald-600/20 text-emerald-300 text-xs font-medium hover:bg-emerald-600/30 cursor-pointer"
                      >
                        Resolve
                      </button>
                    )}
                    {rep.status !== 'dismissed' && (
                      <button
                        type="button"
                        onClick={() => handleReportStatus(rep.id, 'dismissed')}
                        className="px-3 py-1.5 rounded-lg bg-[var(--bg-surface-alt)] text-[var(--text-secondary)] text-xs font-medium cursor-pointer"
                      >
                        Dismiss
                      </button>
                    )}
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}
    </main>
  );
}
