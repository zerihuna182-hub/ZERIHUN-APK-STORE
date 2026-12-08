import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import type { Request, Response } from 'express';
import multer from 'multer';
import { APP_CATEGORIES, REPORT_REASONS } from './src/types/app.ts';
import type { AppCategory, AppRecord, ReportReason } from './src/types/app.ts';
import {
  checkLoginRateLimit,
  clearFailedLogins,
  clearSessionCookie,
  getAuthConfigurationStatus,
  hashPassword,
  isRequestAuthenticated,
  recordFailedLogin,
  requireAdminAuth,
  requireCsrfProtection,
  setSessionCookie,
  signSessionToken,
  verifyAdminPassword,
} from './server/auth.ts';
import {
  addAppReport,
  addAppReview,
  authStore,
  createAppRecord,
  deleteApkFile,
  deleteAppRecord,
  deleteAppReview,
  deleteIconFile,
  deleteScreenshotFiles,
  detectImageMime,
  getAppById,
  getStoreAnalyticsSnapshot,
  incrementAppDownloads,
  isValidApkBuffer,
  listAppReviews,
  listApps,
  listDeveloperProfiles,
  listReports,
  readApkFileStream,
  readIconFile,
  readScreenshotFile,
  saveApkFile,
  saveIconFile,
  saveScreenshotFile,
  slugify,
  updateAppRecord,
  updateReportStatus,
} from './server/storage.ts';

const PORT = Number(process.env.PORT) || 3000;
const MAX_APK_BYTES = 250 * 1024 * 1024;
const MAX_ICON_BYTES = 5 * 1024 * 1024;
const MAX_SCREENSHOTS = 6;

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_APK_BYTES,
    files: 8,
  },
});

function sanitizeCategory(raw: unknown): AppCategory {
  if (typeof raw === 'string' && APP_CATEGORIES.includes(raw as AppCategory)) {
    return raw as AppCategory;
  }
  return 'Utilities';
}

function sanitizeReportReason(raw: unknown): ReportReason {
  if (typeof raw === 'string' && REPORT_REASONS.includes(raw as ReportReason)) {
    return raw as ReportReason;
  }
  return 'Other';
}

function getClientIp(req: Request): string {
  const fwd = req.headers['x-forwarded-for'];
  if (typeof fwd === 'string' && fwd.length > 0) {
    return fwd.split(',')[0].trim();
  }
  return req.ip || 'unknown';
}

async function createServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '1mb' }));

  await listApps();

  // --- Public API Routes ---

  app.get('/api/health', async (_req: Request, res: Response) => {
    const apps = await listApps();
    res.json({ ok: true, storage: 'local', count: apps.length });
  });

  app.get('/api/apps', async (req: Request, res: Response) => {
    try {
      let apps = await listApps();
      const q = typeof req.query.q === 'string' ? req.query.q.trim().toLowerCase() : '';
      const category = typeof req.query.category === 'string' ? req.query.category.trim() : '';
      const featured = req.query.featured === 'true';
      const minRating = typeof req.query.minRating === 'string' ? Number(req.query.minRating) : 0;
      const sort = typeof req.query.sort === 'string' ? req.query.sort : 'latest';

      if (q) {
        apps = apps.filter(
          (a) =>
            a.name.toLowerCase().includes(q) ||
            a.packageName.toLowerCase().includes(q) ||
            a.summary.toLowerCase().includes(q) ||
            a.description.toLowerCase().includes(q) ||
            a.developer.toLowerCase().includes(q) ||
            a.category.toLowerCase().includes(q)
        );
      }

      if (category && category !== 'All') {
        apps = apps.filter((a) => a.category === category);
      }

      if (featured) {
        apps = apps.filter((a) => a.featured);
      }

      if (Number.isFinite(minRating) && minRating > 0) {
        apps = apps.filter((a) => a.ratingAverage >= minRating);
      }

      if (sort === 'downloads') {
        apps.sort((a, b) => b.downloads - a.downloads);
      } else if (sort === 'rating') {
        apps.sort((a, b) => b.ratingAverage - a.ratingAverage || b.downloads - a.downloads);
      } else if (sort === 'name') {
        apps.sort((a, b) => a.name.localeCompare(b.name));
      } else {
        apps.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());
      }

      res.json({ apps, categories: APP_CATEGORIES });
    } catch {
      res.status(500).json({ error: 'Unable to load applications.' });
    }
  });

  app.get('/api/apps/:id', async (req: Request, res: Response) => {
    const item = await getAppById(String(req.params.id));
    if (!item) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    res.json({ app: item });
  });

  app.get('/api/apps/:id/icon', async (req: Request, res: Response) => {
    const item = await getAppById(String(req.params.id));
    if (!item) {
      res.status(404).end();
      return;
    }
    if (item.iconKey) {
      const iconData = await readIconFile(item.iconKey);
      if (iconData) {
        res.setHeader('Content-Type', iconData.mime);
        res.setHeader('Cache-Control', 'public, max-age=3600');
        res.send(iconData.buffer);
        return;
      }
    }
    res.redirect(item.iconUrl);
  });

  app.get('/api/apps/:id/screenshots/:key', async (req: Request, res: Response) => {
    const data = await readScreenshotFile(String(req.params.key));
    if (!data) {
      res.status(404).end();
      return;
    }
    res.setHeader('Content-Type', data.mime);
    res.setHeader('Cache-Control', 'public, max-age=3600');
    res.send(data.buffer);
  });

  app.get('/api/apps/:id/download', async (req: Request, res: Response) => {
    try {
      const item = await getAppById(String(req.params.id));
      if (!item) {
        res.status(404).json({ error: 'Requested APK application was not found.' });
        return;
      }

      const { stream, size } = await readApkFileStream(item.apkKey);
      await incrementAppDownloads(item.id);

      const safeDownloadName = `${slugify(item.name)}-v${item.version.replace(/[^a-zA-Z0-9._-]/g, '')}.apk`;
      res.setHeader('Content-Type', 'application/vnd.android.package-archive');
      res.setHeader('Content-Disposition', `attachment; filename="${safeDownloadName}"`);
      res.setHeader('Content-Length', String(size));
      res.setHeader('X-Content-Type-Options', 'nosniff');
      res.setHeader('Cache-Control', 'no-store');

      stream.on('error', () => {
        if (!res.headersSent) {
          res.status(500).json({ error: 'Failed to stream APK binary.' });
        } else {
          res.destroy();
        }
      });
      stream.pipe(res);
    } catch {
      res.status(404).json({ error: 'APK binary is unavailable in storage.' });
    }
  });

  // --- Reviews & Ratings ---

  app.get('/api/apps/:id/reviews', async (req: Request, res: Response) => {
    const item = await getAppById(String(req.params.id));
    if (!item) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    const reviews = await listAppReviews(item.id);
    res.json({
      reviews,
      averageRating: item.ratingAverage,
      totalReviews: item.ratingCount,
    });
  });

  app.post('/api/apps/:id/reviews', requireCsrfProtection, async (req: Request, res: Response) => {
    const authorName = typeof req.body?.authorName === 'string' ? req.body.authorName.trim() : '';
    const title = typeof req.body?.title === 'string' ? req.body.title.trim() : '';
    const comment = typeof req.body?.comment === 'string' ? req.body.comment.trim() : '';
    const rating = Number(req.body?.rating);

    if (authorName.length < 2 || authorName.length > 60) {
      res.status(400).json({ error: 'Display name must be between 2 and 60 characters.' });
      return;
    }
    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      res.status(400).json({ error: 'Rating must be between 1 and 5 stars.' });
      return;
    }
    if (comment.length < 5 || comment.length > 1000) {
      res.status(400).json({ error: 'Review comment must be between 5 and 1000 characters.' });
      return;
    }

    const result = await addAppReview({
      appId: String(req.params.id),
      authorName,
      rating,
      title: title.slice(0, 100) || `${rating}-Star Review`,
      comment,
    });
    if (!result) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    res.status(201).json(result);
  });

  // --- Report Application ---

  app.post('/api/apps/:id/report', requireCsrfProtection, async (req: Request, res: Response) => {
    const reason = sanitizeReportReason(req.body?.reason);
    const details = typeof req.body?.details === 'string' ? req.body.details.trim() : '';
    const reporterEmail =
      typeof req.body?.reporterEmail === 'string' ? req.body.reporterEmail.trim().slice(0, 120) : undefined;

    if (details.length < 10 || details.length > 1000) {
      res.status(400).json({ error: 'Please describe the issue in at least 10 characters.' });
      return;
    }
    if (reporterEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(reporterEmail)) {
      res.status(400).json({ error: 'Please enter a valid contact email or leave it blank.' });
      return;
    }

    const report = await addAppReport({
      appId: String(req.params.id),
      reason,
      details,
      reporterEmail,
    });
    if (!report) {
      res.status(404).json({ error: 'Application not found.' });
      return;
    }
    res.status(201).json({ report });
  });

  // --- Developer Profiles ---

  app.get('/api/developers', async (_req: Request, res: Response) => {
    const developers = await listDeveloperProfiles();
    res.json({ developers });
  });

  app.get('/api/developers/:slug', async (req: Request, res: Response) => {
    const developers = await listDeveloperProfiles();
    const targetSlug = String(req.params.slug).toLowerCase();
    const profile = developers.find((d) => d.developerSlug === targetSlug);
    if (!profile) {
      res.status(404).json({ error: 'Developer profile not found.' });
      return;
    }
    res.json({ developer: profile });
  });

  // --- Admin Auth Routes ---

  app.get('/api/admin/session', async (req: Request, res: Response) => {
    const status = await getAuthConfigurationStatus(authStore);
    const authenticated = isRequestAuthenticated(req);
    res.json({
      authenticated,
      setupRequired: status.setupRequired,
      authSource: status.authSource,
    });
  });

  app.post('/api/admin/bootstrap', requireCsrfProtection, async (req: Request, res: Response) => {
    try {
      const status = await getAuthConfigurationStatus(authStore);
      if (!status.setupRequired) {
        res.status(409).json({ error: 'Administrator credentials are already configured.' });
        return;
      }
      const password = typeof req.body?.password === 'string' ? req.body.password : '';
      if (password.length < 8) {
        res.status(400).json({ error: 'Administrator password must be at least 8 characters.' });
        return;
      }
      const hash = hashPassword(password);
      await authStore.setPasswordHash(hash);

      const token = signSessionToken();
      setSessionCookie(res, token);
      res.status(201).json({ authenticated: true });
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Unable to claim administrator access.';
      res.status(409).json({ error: message });
    }
  });

  app.post('/api/admin/login', requireCsrfProtection, async (req: Request, res: Response) => {
    const ip = getClientIp(req);
    const rateCheck = checkLoginRateLimit(ip);
    if (!rateCheck.allowed) {
      res.status(429).json({
        error: `Too many login attempts. Try again in ${rateCheck.retryAfterSec} seconds.`,
      });
      return;
    }

    const status = await getAuthConfigurationStatus(authStore);
    if (status.setupRequired) {
      res.status(400).json({ error: 'First-time administrator password setup is required.' });
      return;
    }

    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const valid = await verifyAdminPassword(password, authStore);
    if (!valid) {
      recordFailedLogin(ip);
      res.status(401).json({ error: 'Invalid administrator credentials.' });
      return;
    }

    clearFailedLogins(ip);
    const token = signSessionToken();
    setSessionCookie(res, token);
    res.json({ authenticated: true });
  });

  app.post('/api/admin/logout', requireCsrfProtection, (_req: Request, res: Response) => {
    clearSessionCookie(res);
    res.json({ authenticated: false });
  });

  // --- Protected Admin Routes ---

  app.get('/api/admin/stats', requireAdminAuth, async (_req: Request, res: Response) => {
    const { apps, reviews, reports, dailyDownloads } = await getStoreAnalyticsSnapshot();
    const totalDownloads = apps.reduce((sum, a) => sum + a.downloads, 0);
    const totalStorageBytes = apps.reduce((sum, a) => sum + a.fileSize, 0);
    const featuredCount = apps.filter((a) => a.featured).length;
    const ratedApps = apps.filter((a) => a.ratingCount > 0);
    const averageStoreRating =
      ratedApps.length > 0
        ? Number((ratedApps.reduce((s, a) => s + a.ratingAverage, 0) / ratedApps.length).toFixed(1))
        : 0;

    const categories: Record<string, { count: number; downloads: number }> = {};
    for (const appItem of apps) {
      const prev = categories[appItem.category] ?? { count: 0, downloads: 0 };
      categories[appItem.category] = {
        count: prev.count + 1,
        downloads: prev.downloads + appItem.downloads,
      };
    }

    const topApps = [...apps].sort((a, b) => b.downloads - a.downloads).slice(0, 5);
    const recentApps = [...apps]
      .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
      .slice(0, 5);

    res.json({
      totalApps: apps.length,
      totalDownloads,
      totalStorageBytes,
      featuredCount,
      totalReviews: reviews.length,
      openReportsCount: reports.filter((r) => r.status === 'open').length,
      averageStoreRating,
      categories,
      dailyDownloads,
      topApps,
      recentApps,
      reports: reports.slice(0, 30),
    });
  });

  app.get('/api/admin/reports', requireAdminAuth, async (_req: Request, res: Response) => {
    const reports = await listReports();
    res.json({ reports });
  });

  app.patch(
    '/api/admin/reports/:reportId',
    requireCsrfProtection,
    requireAdminAuth,
    async (req: Request, res: Response) => {
      const status = req.body?.status;
      if (status !== 'open' && status !== 'resolved' && status !== 'dismissed') {
        res.status(400).json({ error: 'Invalid report status.' });
        return;
      }
      const updated = await updateReportStatus(String(req.params.reportId), status);
      if (!updated) {
        res.status(404).json({ error: 'Report not found.' });
        return;
      }
      res.json({ report: updated });
    }
  );

  app.delete(
    '/api/admin/apps/:id/reviews/:reviewId',
    requireCsrfProtection,
    requireAdminAuth,
    async (req: Request, res: Response) => {
      const deleted = await deleteAppReview(String(req.params.id), String(req.params.reviewId));
      if (!deleted) {
        res.status(404).json({ error: 'Review not found.' });
        return;
      }
      res.json({ deleted: true });
    }
  );

  app.post(
    '/api/admin/apps',
    requireCsrfProtection,
    requireAdminAuth,
    upload.fields([
      { name: 'apk', maxCount: 1 },
      { name: 'icon', maxCount: 1 },
      { name: 'screenshots', maxCount: MAX_SCREENSHOTS },
    ]),
    async (req: Request, res: Response) => {
      try {
        const files = req.files as Record<string, Express.Multer.File[]> | undefined;
        const apkFile = files?.apk?.[0];
        const iconFile = files?.icon?.[0];
        const screenshotFiles = files?.screenshots ?? [];

        if (!apkFile) {
          res.status(400).json({ error: 'An Android .apk file is required.' });
          return;
        }
        if (!apkFile.originalname.toLowerCase().endsWith('.apk')) {
          res.status(400).json({ error: 'Invalid file extension. Only .apk packages are allowed.' });
          return;
        }
        if (apkFile.size > MAX_APK_BYTES || apkFile.size === 0) {
          res.status(400).json({ error: 'APK file size must be between 1 byte and 250 MB.' });
          return;
        }
        if (!isValidApkBuffer(apkFile.buffer)) {
          res.status(400).json({ error: 'Uploaded file is not a valid Android APK archive.' });
          return;
        }

        const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
        const packageName = typeof req.body.packageName === 'string' ? req.body.packageName.trim() : '';
        const version = typeof req.body.version === 'string' ? req.body.version.trim() : '';
        const summary = typeof req.body.summary === 'string' ? req.body.summary.trim() : '';
        const description = typeof req.body.description === 'string' ? req.body.description.trim() : '';
        const developer =
          typeof req.body.developer === 'string' && req.body.developer.trim()
            ? req.body.developer.trim()
            : 'Zerihun Verified Publisher';
        const minAndroid = typeof req.body.minAndroid === 'string' ? req.body.minAndroid.trim() : 'Android 9.0+';
        const releaseNotes = typeof req.body.releaseNotes === 'string' ? req.body.releaseNotes.trim() : '';
        const featured = req.body.featured === 'true' || req.body.featured === true;
        const category = sanitizeCategory(req.body.category);

        if (!name || !packageName || !version || !summary) {
          res.status(400).json({
            error: 'Application name, package ID, version, and summary are required.',
          });
          return;
        }

        const id = `${slugify(name)}-${crypto.randomBytes(3).toString('hex')}`;
        const apkKey = `${id}-${Date.now()}.apk`;
        await saveApkFile(apkKey, apkFile.buffer);

        let iconKey: string | undefined;
        let iconUrl = '/src/assets/images/app_icon_utility_1796733242650.jpg';

        if (iconFile) {
          if (iconFile.size > MAX_ICON_BYTES) {
            await deleteApkFile(apkKey);
            res.status(400).json({ error: 'App icon must be under 5 MB.' });
            return;
          }
          const detected = detectImageMime(iconFile.buffer);
          if (!detected) {
            await deleteApkFile(apkKey);
            res.status(400).json({ error: 'App icon must be a valid PNG, JPEG, or WEBP image.' });
            return;
          }
          iconKey = `${id}-icon-${Date.now()}${detected.ext}`;
          await saveIconFile(iconKey, iconFile.buffer);
          iconUrl = `/api/apps/${id}/icon?t=${Date.now()}`;
        }

        const screenshotKeys: string[] = [];
        const screenshots: string[] = [];
        for (let i = 0; i < screenshotFiles.length; i++) {
          const sf = screenshotFiles[i];
          if (sf.size > MAX_ICON_BYTES) continue;
          const detected = detectImageMime(sf.buffer);
          if (!detected) continue;
          const sKey = `${id}-shot-${Date.now()}-${i}${detected.ext}`;
          await saveScreenshotFile(sKey, sf.buffer);
          screenshotKeys.push(sKey);
          screenshots.push(`/api/apps/${id}/screenshots/${sKey}`);
        }

        const sha256 = crypto.createHash('sha256').update(apkFile.buffer).digest('hex');
        const now = new Date().toISOString();
        const resolvedNotes = releaseNotes || `Initial release v${version}.`;

        const record: AppRecord = {
          id,
          slug: slugify(name),
          name,
          packageName,
          version,
          category,
          summary,
          description: description || summary,
          developer,
          developerSlug: slugify(developer),
          minAndroid,
          featured,
          releaseNotes: resolvedNotes,
          fileName: `${slugify(name)}-v${version}.apk`,
          fileSize: apkFile.size,
          sha256,
          apkKey,
          iconUrl,
          iconKey,
          screenshots,
          screenshotKeys,
          ratingAverage: 0,
          ratingCount: 0,
          versionHistory: [
            {
              version,
              releaseNotes: resolvedNotes,
              fileSize: apkFile.size,
              updatedAt: now,
            },
          ],
          downloads: 0,
          createdAt: now,
          updatedAt: now,
        };

        await createAppRecord(record);
        res.status(201).json({ app: record });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to upload APK package.';
        res.status(500).json({ error: message });
      }
    }
  );

  app.put(
    '/api/admin/apps/:id',
    requireCsrfProtection,
    requireAdminAuth,
    upload.fields([
      { name: 'apk', maxCount: 1 },
      { name: 'icon', maxCount: 1 },
      { name: 'screenshots', maxCount: MAX_SCREENSHOTS },
    ]),
    async (req: Request, res: Response) => {
      try {
        const appId = String(req.params.id);
        const existing = await getAppById(appId);
        if (!existing) {
          res.status(404).json({ error: 'Application not found.' });
          return;
        }

        const files = req.files as Record<string, Express.Multer.File[]> | undefined;
        const apkFile = files?.apk?.[0];
        const iconFile = files?.icon?.[0];
        const screenshotFiles = files?.screenshots ?? [];

        let nextApkKey = existing.apkKey;
        let nextFileSize = existing.fileSize;
        let nextSha256 = existing.sha256;
        let oldApkToDelete: string | null = null;

        if (apkFile) {
          if (!apkFile.originalname.toLowerCase().endsWith('.apk')) {
            res.status(400).json({ error: 'Invalid file extension. Only .apk packages are allowed.' });
            return;
          }
          if (apkFile.size > MAX_APK_BYTES || apkFile.size === 0) {
            res.status(400).json({ error: 'APK file size must be between 1 byte and 250 MB.' });
            return;
          }
          if (!isValidApkBuffer(apkFile.buffer)) {
            res.status(400).json({ error: 'Uploaded file is not a valid Android APK archive.' });
            return;
          }
          nextApkKey = `${existing.id}-${Date.now()}.apk`;
          await saveApkFile(nextApkKey, apkFile.buffer);
          nextFileSize = apkFile.size;
          nextSha256 = crypto.createHash('sha256').update(apkFile.buffer).digest('hex');
          oldApkToDelete = existing.apkKey;
        }

        let nextIconKey = existing.iconKey;
        let nextIconUrl = existing.iconUrl;
        let oldIconToDelete: string | undefined;

        if (iconFile) {
          if (iconFile.size > MAX_ICON_BYTES) {
            if (oldApkToDelete) await deleteApkFile(nextApkKey);
            res.status(400).json({ error: 'App icon must be under 5 MB.' });
            return;
          }
          const detected = detectImageMime(iconFile.buffer);
          if (!detected) {
            if (oldApkToDelete) await deleteApkFile(nextApkKey);
            res.status(400).json({ error: 'App icon must be a valid PNG, JPEG, or WEBP image.' });
            return;
          }
          nextIconKey = `${existing.id}-icon-${Date.now()}${detected.ext}`;
          await saveIconFile(nextIconKey, iconFile.buffer);
          nextIconUrl = `/api/apps/${existing.id}/icon?t=${Date.now()}`;
          oldIconToDelete = existing.iconKey;
        }

        let nextScreenshotKeys = existing.screenshotKeys ?? [];
        let nextScreenshots = existing.screenshots ?? [];
        let oldScreenshotsToDelete: string[] | undefined;

        if (screenshotFiles.length > 0) {
          const uploadedKeys: string[] = [];
          const uploadedUrls: string[] = [];
          for (let i = 0; i < screenshotFiles.length; i++) {
            const sf = screenshotFiles[i];
            if (sf.size > MAX_ICON_BYTES) continue;
            const detected = detectImageMime(sf.buffer);
            if (!detected) continue;
            const sKey = `${existing.id}-shot-${Date.now()}-${i}${detected.ext}`;
            await saveScreenshotFile(sKey, sf.buffer);
            uploadedKeys.push(sKey);
            uploadedUrls.push(`/api/apps/${existing.id}/screenshots/${sKey}`);
          }
          if (uploadedUrls.length > 0) {
            oldScreenshotsToDelete = existing.screenshotKeys;
            nextScreenshotKeys = uploadedKeys;
            nextScreenshots = uploadedUrls;
          }
        }

        const nextName =
          typeof req.body.name === 'string' && req.body.name.trim()
            ? req.body.name.trim()
            : existing.name;
        const nextVersion =
          typeof req.body.version === 'string' && req.body.version.trim()
            ? req.body.version.trim()
            : existing.version;
        const nextDeveloper =
          typeof req.body.developer === 'string' && req.body.developer.trim()
            ? req.body.developer.trim()
            : existing.developer;
        const nextReleaseNotes =
          typeof req.body.releaseNotes === 'string' && req.body.releaseNotes.trim()
            ? req.body.releaseNotes.trim()
            : existing.releaseNotes;
        const now = new Date().toISOString();

        const updated = await updateAppRecord(existing.id, (curr) => {
          const history = Array.isArray(curr.versionHistory) ? [...curr.versionHistory] : [];
          if (nextVersion !== curr.version || Boolean(apkFile)) {
            history.unshift({
              version: nextVersion,
              releaseNotes: nextReleaseNotes,
              fileSize: nextFileSize,
              updatedAt: now,
            });
          }
          return {
            ...curr,
            name: nextName,
            slug: slugify(nextName),
            packageName:
              typeof req.body.packageName === 'string' && req.body.packageName.trim()
                ? req.body.packageName.trim()
                : curr.packageName,
            version: nextVersion,
            category: req.body.category ? sanitizeCategory(req.body.category) : curr.category,
            summary:
              typeof req.body.summary === 'string' && req.body.summary.trim()
                ? req.body.summary.trim()
                : curr.summary,
            description:
              typeof req.body.description === 'string' && req.body.description.trim()
                ? req.body.description.trim()
                : curr.description,
            developer: nextDeveloper,
            developerSlug: slugify(nextDeveloper),
            minAndroid:
              typeof req.body.minAndroid === 'string' && req.body.minAndroid.trim()
                ? req.body.minAndroid.trim()
                : curr.minAndroid,
            featured:
              req.body.featured !== undefined
                ? req.body.featured === 'true' || req.body.featured === true
                : curr.featured,
            releaseNotes: nextReleaseNotes,
            fileName: `${slugify(nextName)}-v${nextVersion}.apk`,
            fileSize: nextFileSize,
            sha256: nextSha256,
            apkKey: nextApkKey,
            iconKey: nextIconKey,
            iconUrl: nextIconUrl,
            screenshotKeys: nextScreenshotKeys,
            screenshots: nextScreenshots,
            versionHistory: history.slice(0, 15),
            updatedAt: now,
          };
        });

        if (oldApkToDelete) await deleteApkFile(oldApkToDelete);
        if (oldIconToDelete) await deleteIconFile(oldIconToDelete);
        if (oldScreenshotsToDelete) await deleteScreenshotFiles(oldScreenshotsToDelete);

        res.json({ app: updated });
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Failed to update application.';
        res.status(500).json({ error: message });
      }
    }
  );

  app.delete(
    '/api/admin/apps/:id',
    requireCsrfProtection,
    requireAdminAuth,
    async (req: Request, res: Response) => {
      const removed = await deleteAppRecord(String(req.params.id));
      if (!removed) {
        res.status(404).json({ error: 'Application not found.' });
        return;
      }
      await deleteApkFile(removed.apkKey);
      await deleteIconFile(removed.iconKey);
      await deleteScreenshotFiles(removed.screenshotKeys);
      res.json({ deleted: true, id: removed.id });
    }
  );

  app.use((err: unknown, _req: Request, res: Response, next: express.NextFunction) => {
    if (err instanceof multer.MulterError) {
      if (err.code === 'LIMIT_FILE_SIZE') {
        res.status(413).json({ error: 'Uploaded file exceeds the 250 MB size limit.' });
        return;
      }
      res.status(400).json({ error: err.message });
      return;
    }
    if (err) {
      res.status(500).json({ error: 'Internal server error.' });
      return;
    }
    next();
  });

  const distDir = path.resolve(process.cwd(), 'dist');
  const isProd = process.env.NODE_ENV === 'production' && fs.existsSync(distDir);

  if (isProd) {
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ZERIHUN APK STORE listening on http://localhost:${PORT}`);
  });
}

createServer().catch((err) => {
  console.error('Server failed to start:', err);
  process.exit(1);
});
