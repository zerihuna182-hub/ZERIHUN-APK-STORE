import { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Bookmark,
  Check,
  Copy,
  Download,
  Flag,
  Loader2,
  ShieldCheck,
  Star,
  X,
} from 'lucide-react';
import { REPORT_REASONS } from '../types/app';
import type { AppRecord, ReportReason, ReviewRecord } from '../types/app';
import type { TranslationBundle } from '../i18n/translations';
import {
  downloadApkBinary,
  fetchAppById,
  fetchAppReviews,
  resolveApiUrl,
  submitAppReport,
  submitAppReview,
} from '../lib/api';
import { formatBytes, formatDate, formatDownloads } from '../lib/format';
import { AppIcon } from '../components/AppIcon';

interface AppDetailPageProps {
  appId: string;
  initialApp?: AppRecord;
  isFavorite: boolean;
  onToggleFavorite: (id: string) => void;
  onSelectDeveloper: (slug: string) => void;
  onBack: () => void;
  onRefreshCatalog: () => Promise<void>;
  t: TranslationBundle;
}

export function AppDetailPage({
  appId,
  initialApp,
  isFavorite,
  onToggleFavorite,
  onSelectDeveloper,
  onBack,
  onRefreshCatalog,
  t,
}: AppDetailPageProps) {
  const [app, setApp] = useState<AppRecord | null>(initialApp ?? null);
  const [loading, setLoading] = useState(!initialApp);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadProgress, setDownloadProgress] = useState<number | null>(null);
  const [downloadError, setDownloadError] = useState<string | null>(null);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [copiedHash, setCopiedHash] = useState(false);

  // Screenshots lightbox
  const [activeScreenshot, setActiveScreenshot] = useState<string | null>(null);

  // Reviews
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(false);
  const [reviewAuthor, setReviewAuthor] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewTitle, setReviewTitle] = useState('');
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState(false);

  // Report modal
  const [reportOpen, setReportOpen] = useState(false);
  const [reportReason, setReportReason] = useState<ReportReason>('Broken APK');
  const [reportDetails, setReportDetails] = useState('');
  const [reportEmail, setReportEmail] = useState('');
  const [reportSubmitting, setReportSubmitting] = useState(false);
  const [reportError, setReportError] = useState<string | null>(null);
  const [reportSuccess, setReportSuccess] = useState(false);

  const loadAppAndReviews = async () => {
    setLoading(true);
    setLoadError(null);
    setReviewsLoading(true);
    try {
      const [fresh, revData] = await Promise.all([fetchAppById(appId), fetchAppReviews(appId)]);
      setApp(fresh);
      setReviews(revData.reviews);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Unable to load application details.');
    } finally {
      setLoading(false);
      setReviewsLoading(false);
    }
  };

  useEffect(() => {
    loadAppAndReviews();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [appId]);

  const handleDownload = async () => {
    if (!app || downloading) return;
    setDownloading(true);
    setDownloadProgress(0);
    setDownloadError(null);
    setDownloadSuccess(false);

    try {
      await downloadApkBinary(app, (pct) => setDownloadProgress(pct));
      setDownloadSuccess(true);
      const updated = await fetchAppById(app.id);
      setApp(updated);
      await onRefreshCatalog();
    } catch (err) {
      setDownloadError(err instanceof Error ? err.message : 'Download failed.');
    } finally {
      setDownloading(false);
      setDownloadProgress(null);
    }
  };

  const handleCopySha = async () => {
    if (!app?.sha256) return;
    try {
      await navigator.clipboard.writeText(app.sha256);
      setCopiedHash(true);
      setTimeout(() => setCopiedHash(false), 2000);
    } catch {
      // Clipboard blocked
    }
  };

  const handleReviewSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!app) return;
    setReviewError(null);
    setReviewSuccess(false);
    setReviewSubmitting(true);
    try {
      const res = await submitAppReview(app.id, {
        authorName: reviewAuthor.trim(),
        rating: reviewRating,
        title: reviewTitle.trim(),
        comment: reviewComment.trim(),
      });
      setReviews((prev) => [res.review, ...prev]);
      setApp(res.app);
      setReviewAuthor('');
      setReviewRating(5);
      setReviewTitle('');
      setReviewComment('');
      setReviewSuccess(true);
      await onRefreshCatalog();
    } catch (err) {
      setReviewError(err instanceof Error ? err.message : 'Unable to publish review.');
    } finally {
      setReviewSubmitting(false);
    }
  };

  const handleReportSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!app) return;
    setReportError(null);
    setReportSubmitting(true);
    try {
      await submitAppReport(app.id, {
        reason: reportReason,
        details: reportDetails.trim(),
        reporterEmail: reportEmail.trim() || undefined,
      });
      setReportSuccess(true);
      setReportDetails('');
      setReportEmail('');
    } catch (err) {
      setReportError(err instanceof Error ? err.message : 'Unable to submit report.');
    } finally {
      setReportSubmitting(false);
    }
  };

  if (loading && !app) {
    return (
      <main className="max-w-6xl mx-auto px-6 py-10">
        <div className="h-8 w-40 rounded bg-[var(--bg-surface)] animate-pulse mb-8" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
          <div className="lg:col-span-8 h-96 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] animate-pulse" />
          <div className="lg:col-span-4 h-72 rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-subtle)] animate-pulse" />
        </div>
      </main>
    );
  }

  if (loadError || !app) {
    return (
      <main className="max-w-3xl mx-auto px-6 py-16 text-center">
        <div className="rounded-2xl bg-[var(--bg-surface)] border border-red-500/35 p-10">
          <h1 className="font-display text-2xl font-bold text-[var(--text-primary)]">
            Application Unavailable
          </h1>
          <p className="mt-3 text-sm text-[var(--text-secondary)]">
            {loadError || 'The requested APK package could not be found.'}
          </p>
          <div className="mt-6 flex items-center justify-center gap-4">
            <button
              type="button"
              onClick={onBack}
              className="px-5 py-2.5 rounded-xl bg-[var(--bg-surface-alt)] text-[var(--text-primary)] text-sm font-medium cursor-pointer"
            >
              {t.detail.backToApps}
            </button>
            <button
              type="button"
              onClick={loadAppAndReviews}
              className="px-5 py-2.5 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-text)] text-sm font-semibold cursor-pointer"
            >
              Retry
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-6xl mx-auto px-6 py-10">
      <button
        type="button"
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-medium text-[var(--text-secondary)] hover:text-[var(--accent-link)] transition-colors cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>{t.detail.backToApps}</span>
      </button>

      <div className="mt-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Main Content */}
        <div className="lg:col-span-8 space-y-8">
          <section className="bg-[var(--bg-surface)] border border-[var(--border-gold)] rounded-2xl p-7 sm:p-9">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6">
              <div className="flex flex-col sm:flex-row sm:items-center gap-6 min-w-0">
                <AppIcon src={app.iconUrl} alt={`${app.name} icon`} sizeClass="w-24 h-24" />
                <div className="min-w-0">
                  <p className="text-xs font-medium text-[var(--accent-link)]">
                    {app.category}
                    {app.featured ? ' · Featured Release' : ''}
                    {app.ratingCount > 0 ? ` · ${app.ratingAverage.toFixed(1)} ★ (${app.ratingCount})` : ''}
                  </p>
                  <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold text-[var(--text-primary)]">
                    {app.name}
                  </h1>
                  <p className="mt-2 text-sm text-[var(--text-secondary)]">
                    <button
                      type="button"
                      onClick={() => onSelectDeveloper(app.developerSlug)}
                      className="font-medium hover:text-[var(--accent-link)] hover:underline cursor-pointer"
                    >
                      {app.developer}
                    </button>
                    <span aria-hidden="true"> · </span>
                    <span className="font-mono text-xs text-[var(--text-muted)]">{app.packageName}</span>
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleFavorite(app.id)}
                  className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border text-xs font-medium transition-colors cursor-pointer ${
                    isFavorite
                      ? 'bg-[var(--accent-gold)] text-[var(--accent-gold-text)] border-[var(--accent-gold)] font-semibold'
                      : 'bg-[var(--bg-surface-alt)] text-[var(--text-primary)] border-[var(--border-gold)] hover:border-[var(--accent-gold)]'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${isFavorite ? 'fill-current' : ''}`} />
                  <span>{isFavorite ? 'Saved' : 'Save'}</span>
                </button>
              </div>
            </div>

            <p className="mt-7 text-base text-[var(--text-primary)] leading-relaxed border-t border-[var(--border-subtle)] pt-6">
              {app.summary}
            </p>
          </section>

          {/* Screenshots Gallery */}
          {app.screenshots && app.screenshots.length > 0 && (
            <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-7 sm:p-9">
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mb-5">
                {t.detail.screenshotsTitle}
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {app.screenshots.map((shotUrl, idx) => {
                  const resolved = resolveApiUrl(shotUrl);
                  return (
                    <button
                      key={shotUrl}
                      type="button"
                      onClick={() => setActiveScreenshot(resolved)}
                      className="group relative aspect-video rounded-xl overflow-hidden border border-[var(--border-gold)] bg-[var(--bg-surface-alt)] cursor-pointer focus-visible:outline-2 focus-visible:outline-[var(--accent-gold)]"
                    >
                      <img
                        src={resolved}
                        alt={`${app.name} screenshot ${idx + 1}`}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                      />
                    </button>
                  );
                })}
              </div>
            </section>
          )}

          {/* Description & Version History */}
          <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-7 sm:p-9 space-y-6">
            <div>
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                {t.detail.aboutTitle}
              </h2>
              <p className="mt-3 text-sm sm:text-base text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                {app.description}
              </p>
            </div>

            <div className="pt-6 border-t border-[var(--border-subtle)]">
              <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                {t.detail.whatsNew} (v{app.version})
              </h2>
              <p className="mt-3 text-sm text-[var(--text-secondary)] leading-relaxed whitespace-pre-line">
                {app.releaseNotes}
              </p>
            </div>

            {app.versionHistory && app.versionHistory.length > 0 && (
              <div className="pt-6 border-t border-[var(--border-subtle)]">
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mb-4">
                  {t.detail.versionHistory}
                </h2>
                <ul className="divide-y divide-[var(--border-subtle)]">
                  {app.versionHistory.map((ver, idx) => (
                    <li key={`${ver.version}-${idx}`} className="py-3.5 space-y-1">
                      <div className="flex items-center justify-between gap-4 text-xs">
                        <span className="font-mono font-semibold text-[var(--accent-link)]">
                          v{ver.version}
                        </span>
                        <span className="font-mono text-[var(--text-muted)] tabular-nums">
                          {formatBytes(ver.fileSize)} · {formatDate(ver.updatedAt)}
                        </span>
                      </div>
                      <p className="text-xs text-[var(--text-secondary)]">{ver.releaseNotes}</p>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </section>

          {/* Package Metadata */}
          <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-7 sm:p-9">
            <h2 className="font-display text-xl font-bold text-[var(--text-primary)] mb-5">
              {t.detail.metadataTitle}
            </h2>
            <dl className="divide-y divide-[var(--border-subtle)] text-sm">
              <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <dt className="text-[var(--text-muted)]">{t.detail.developerLabel}</dt>
                <dd>
                  <button
                    type="button"
                    onClick={() => onSelectDeveloper(app.developerSlug)}
                    className="font-medium text-[var(--accent-link)] hover:underline cursor-pointer"
                  >
                    {app.developer}
                  </button>
                </dd>
              </div>
              <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <dt className="text-[var(--text-muted)]">{t.detail.packageId}</dt>
                <dd className="font-mono text-[var(--text-primary)]">{app.packageName}</dd>
              </div>
              <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <dt className="text-[var(--text-muted)]">{t.detail.versionLabel}</dt>
                <dd className="font-mono text-[var(--text-primary)] tabular-nums">v{app.version}</dd>
              </div>
              <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <dt className="text-[var(--text-muted)]">{t.detail.sizeLabel}</dt>
                <dd className="font-mono text-[var(--text-primary)] tabular-nums">
                  {formatBytes(app.fileSize)}
                </dd>
              </div>
              <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <dt className="text-[var(--text-muted)]">{t.detail.minAndroidLabel}</dt>
                <dd className="text-[var(--text-primary)]">{app.minAndroid}</dd>
              </div>
              <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <dt className="text-[var(--text-muted)]">{t.detail.downloadsLabel}</dt>
                <dd className="font-mono text-[var(--accent-gold)] tabular-nums">
                  {formatDownloads(app.downloads)}
                </dd>
              </div>
              <div className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <dt className="text-[var(--text-muted)]">{t.detail.updatedLabel}</dt>
                <dd className="text-[var(--text-primary)]">{formatDate(app.updatedAt)}</dd>
              </div>
              <div className="py-3.5 flex flex-col gap-2">
                <div className="flex items-center justify-between">
                  <dt className="text-[var(--text-muted)]">{t.detail.checksumLabel}</dt>
                  <button
                    type="button"
                    onClick={handleCopySha}
                    className="inline-flex items-center gap-1.5 text-xs font-medium text-[var(--accent-link)] hover:underline cursor-pointer"
                  >
                    {copiedHash ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedHash ? t.detail.copied : t.detail.copyHash}</span>
                  </button>
                </div>
                <dd className="font-mono text-xs text-[var(--text-secondary)] break-all bg-[var(--bg-input)] px-3.5 py-2.5 rounded-lg border border-[var(--border-subtle)]">
                  {app.sha256}
                </dd>
              </div>
            </dl>
          </section>

          {/* Ratings & Reviews */}
          <section className="bg-[var(--bg-surface)] border border-[var(--border-subtle)] rounded-2xl p-7 sm:p-9 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[var(--border-subtle)] pb-5">
              <div>
                <h2 className="font-display text-xl font-bold text-[var(--text-primary)]">
                  {t.detail.reviewsTitle}
                </h2>
                <p className="text-xs text-[var(--text-muted)] mt-1">
                  Community feedback stored directly in the verified marketplace backend
                </p>
              </div>
              <div className="flex items-center gap-2.5">
                <span className="font-mono text-3xl font-bold text-[var(--accent-gold)] tabular-nums">
                  {app.ratingCount > 0 ? app.ratingAverage.toFixed(1) : '—'}
                </span>
                <div className="text-xs text-[var(--text-secondary)]">
                  <div className="flex items-center gap-0.5 text-[var(--accent-gold)]">
                    {[1, 2, 3, 4, 5].map((s) => (
                      <Star
                        key={s}
                        className={`w-3.5 h-3.5 ${
                          s <= Math.round(app.ratingAverage) ? 'fill-current' : 'opacity-30'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="mt-0.5 font-mono tabular-nums">
                    {app.ratingCount} review{app.ratingCount === 1 ? '' : 's'}
                  </p>
                </div>
              </div>
            </div>

            {/* Submit Review Form */}
            <form onSubmit={handleReviewSubmit} className="space-y-4 pb-6 border-b border-[var(--border-subtle)]">
              <h3 className="text-sm font-semibold text-[var(--text-primary)]">
                {t.detail.writeReview}
              </h3>

              {reviewError && (
                <div className="rounded-xl bg-red-950/60 border border-red-500/40 px-4 py-2.5 text-xs text-red-200">
                  {reviewError}
                </div>
              )}
              {reviewSuccess && (
                <div className="rounded-xl bg-emerald-950/60 border border-emerald-500/40 px-4 py-2.5 text-xs text-emerald-200">
                  Your review has been published.
                </div>
              )}

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Your Name *
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={60}
                    value={reviewAuthor}
                    onChange={(e) => setReviewAuthor(e.target.value)}
                    placeholder="e.g. Dawit Tadesse"
                    className="w-full h-10 px-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Star Rating
                  </label>
                  <div className="flex items-center gap-1.5 h-10">
                    {[1, 2, 3, 4, 5].map((star) => (
                      <button
                        key={star}
                        type="button"
                        onClick={() => setReviewRating(star)}
                        aria-label={`Rate ${star} stars`}
                        className="p-1.5 rounded-lg hover:bg-[var(--bg-surface-alt)] cursor-pointer"
                      >
                        <Star
                          className={`w-5 h-5 ${
                            star <= reviewRating
                              ? 'text-[var(--accent-gold)] fill-current'
                              : 'text-[var(--text-muted)]'
                          }`}
                        />
                      </button>
                    ))}
                    <span className="ml-2 text-xs font-mono text-[var(--text-muted)]">
                      {reviewRating} / 5
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Review Title
                </label>
                <input
                  type="text"
                  maxLength={100}
                  value={reviewTitle}
                  onChange={(e) => setReviewTitle(e.target.value)}
                  placeholder="Brief headline for your experience"
                  className="w-full h-10 px-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                  Review Comment *
                </label>
                <textarea
                  rows={3}
                  required
                  minLength={5}
                  maxLength={1000}
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  placeholder="Share device compatibility, speed, or installation feedback..."
                  className="w-full p-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)] focus:outline-none focus:border-[var(--accent-gold)]"
                />
              </div>

              <button
                type="submit"
                disabled={reviewSubmitting}
                className="px-5 py-2.5 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-text)] text-xs font-semibold hover:bg-[var(--accent-gold-hover)] disabled:opacity-60 transition-colors cursor-pointer"
              >
                {reviewSubmitting ? 'Submitting...' : t.detail.submitReview}
              </button>
            </form>

            {/* Reviews List */}
            {reviewsLoading ? (
              <p className="text-xs text-[var(--text-muted)]">Loading reviews...</p>
            ) : reviews.length === 0 ? (
              <p className="text-sm text-[var(--text-secondary)]">
                No reviews yet. Be the first to review {app.name}.
              </p>
            ) : (
              <ul className="divide-y divide-[var(--border-subtle)]">
                {reviews.map((rev) => (
                  <li key={rev.id} className="py-4 space-y-1.5">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold text-[var(--text-primary)]">
                          {rev.authorName}
                        </span>
                        <span className="text-xs font-mono text-[var(--accent-gold)]">
                          {rev.rating}.0 ★
                        </span>
                      </div>
                      <span className="text-xs text-[var(--text-muted)]">
                        {formatDate(rev.createdAt)}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-[var(--text-primary)]">{rev.title}</p>
                    <p className="text-sm text-[var(--text-secondary)] leading-relaxed">
                      {rev.comment}
                    </p>
                  </li>
                ))}
              </ul>
            )}
          </section>
        </div>

        {/* Right Contiguous Download Module */}
        <aside className="lg:col-span-4 lg:sticky lg:top-24 bg-[var(--bg-surface)] border border-[var(--border-gold)] rounded-2xl p-7 space-y-6">
          <div>
            <p className="text-xs font-medium text-[var(--accent-link)]">Direct Android Package</p>
            <p className="mt-2 font-mono text-sm text-[var(--text-primary)] truncate" title={app.fileName}>
              {app.fileName}
            </p>
            <p className="mt-1 text-xs text-[var(--text-muted)] font-mono tabular-nums">
              {formatBytes(app.fileSize)} · v{app.version} · {formatDownloads(app.downloads)} downloads
            </p>
          </div>

          <button
            type="button"
            onClick={handleDownload}
            disabled={downloading}
            className="w-full py-3.5 px-5 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-text)] font-semibold text-sm hover:bg-[var(--accent-gold-hover)] disabled:opacity-70 transition-colors flex items-center justify-center gap-2.5 cursor-pointer"
          >
            {downloading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>
                  {downloadProgress !== null ? `Downloading ${downloadProgress}%` : 'Downloading APK...'}
                </span>
              </>
            ) : (
              <>
                <Download className="w-4 h-4" />
                <span>
                  {t.detail.downloadApk} ({formatBytes(app.fileSize)})
                </span>
              </>
            )}
          </button>

          {downloadError && (
            <div className="rounded-xl bg-red-950/60 border border-red-500/40 px-4 py-3 text-xs text-red-200">
              {downloadError}
            </div>
          )}

          {downloadSuccess && !downloadError && (
            <div className="rounded-xl bg-emerald-950/60 border border-emerald-500/40 px-4 py-3 text-xs text-emerald-200 flex items-center gap-2">
              <Check className="w-4 h-4 shrink-0 text-emerald-400" />
              <span>APK download started. Verify checksum before installing if desired.</span>
            </div>
          )}

          <div className="pt-5 border-t border-[var(--border-subtle)] space-y-4 text-xs text-[var(--text-secondary)] leading-relaxed">
            <div className="flex items-start gap-2.5">
              <ShieldCheck className="w-4 h-4 text-[var(--accent-gold)] shrink-0 mt-0.5" />
              <p>
                Verified archive signature checked on server upload. Direct binary stream with no third-party download wrappers.
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                setReportSuccess(false);
                setReportError(null);
                setReportOpen(true);
              }}
              className="w-full py-2.5 px-4 rounded-xl border border-[var(--border-subtle)] hover:border-red-500/50 text-xs font-medium text-[var(--text-secondary)] hover:text-red-400 transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5" />
              <span>{t.detail.reportIssue}</span>
            </button>
          </div>
        </aside>
      </div>

      {/* Screenshot Lightbox */}
      {activeScreenshot && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setActiveScreenshot(null)}
        >
          <div className="relative max-w-4xl w-full" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setActiveScreenshot(null)}
              aria-label="Close screenshot preview"
              className="absolute -top-11 right-0 p-2 rounded-lg text-white hover:bg-white/10 cursor-pointer"
            >
              <X className="w-6 h-6" />
            </button>
            <img
              src={activeScreenshot}
              alt="Enlarged application screenshot"
              referrerPolicy="no-referrer"
              className="w-full rounded-2xl border border-[#d4af37]/30"
            />
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportOpen && (
        <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
          <div className="w-full max-w-md rounded-2xl bg-[var(--bg-surface)] border border-[var(--border-gold)] p-6 space-y-5">
            <div className="flex items-center justify-between border-b border-[var(--border-subtle)] pb-3">
              <h3 className="font-display text-lg font-bold text-[var(--text-primary)]">
                Report {app.name}
              </h3>
              <button
                type="button"
                onClick={() => setReportOpen(false)}
                aria-label="Close report modal"
                className="text-[var(--text-muted)] hover:text-[var(--text-primary)] cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {reportSuccess ? (
              <div className="space-y-4">
                <p className="text-sm text-emerald-400">
                  Thank you. Your report has been logged for administrator review.
                </p>
                <button
                  type="button"
                  onClick={() => setReportOpen(false)}
                  className="w-full py-2.5 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-text)] text-xs font-semibold cursor-pointer"
                >
                  Done
                </button>
              </div>
            ) : (
              <form onSubmit={handleReportSubmit} className="space-y-4">
                {reportError && (
                  <div className="rounded-xl bg-red-950/60 border border-red-500/40 px-4 py-2.5 text-xs text-red-200">
                    {reportError}
                  </div>
                )}

                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Reason
                  </label>
                  <select
                    value={reportReason}
                    onChange={(e) => setReportReason(e.target.value as ReportReason)}
                    className="w-full h-10 px-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
                  >
                    {REPORT_REASONS.map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Details *
                  </label>
                  <textarea
                    rows={4}
                    required
                    minLength={10}
                    maxLength={1000}
                    value={reportDetails}
                    onChange={(e) => setReportDetails(e.target.value)}
                    placeholder="Describe the broken link, installation error, or policy concern..."
                    className="w-full p-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-[var(--text-secondary)] mb-1">
                    Contact Email (Optional)
                  </label>
                  <input
                    type="email"
                    value={reportEmail}
                    onChange={(e) => setReportEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="w-full h-10 px-3 rounded-xl bg-[var(--bg-input)] border border-[var(--border-subtle)] text-sm text-[var(--text-primary)]"
                  />
                </div>

                <div className="flex items-center justify-end gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setReportOpen(false)}
                    className="px-4 py-2 rounded-xl border border-[var(--border-subtle)] text-xs font-medium text-[var(--text-secondary)] cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={reportSubmitting}
                    className="px-5 py-2 rounded-xl bg-[var(--accent-gold)] text-[var(--accent-gold-text)] text-xs font-semibold cursor-pointer"
                  >
                    {reportSubmitting ? 'Submitting...' : 'Submit Report'}
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </main>
  );
}
