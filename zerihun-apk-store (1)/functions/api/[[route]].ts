import { APP_CATEGORIES, REPORT_REASONS } from '../../src/types/app';
import type {
  AppCategory,
  AppRecord,
  DeveloperProfile,
  ReportReason,
  ReportRecord,
  ReviewRecord,
  VersionHistoryEntry,
} from '../../src/types/app';

interface R2ObjectBody {
  body: ReadableStream<Uint8Array>;
  size: number;
  httpMetadata?: { contentType?: string };
  text(): Promise<string>;
  arrayBuffer(): Promise<ArrayBuffer>;
}

interface R2Bucket {
  get(key: string): Promise<R2ObjectBody | null>;
  put(
    key: string,
    value: ReadableStream<Uint8Array> | ArrayBuffer | ArrayBufferView | string,
    options?: { httpMetadata?: { contentType?: string } }
  ): Promise<unknown>;
  delete(key: string): Promise<void>;
}

interface D1PreparedStatement {
  bind(...values: unknown[]): D1PreparedStatement;
  all<T = Record<string, unknown>>(): Promise<{ results: T[] }>;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  run(): Promise<unknown>;
}

interface D1Database {
  prepare(query: string): D1PreparedStatement;
}

export interface WorkerEnv {
  APK_BUCKET: R2Bucket;
  DB?: D1Database;
  ADMIN_PASSWORD?: string;
  ADMIN_PASSWORD_HASH?: string;
  SESSION_SECRET?: string;
  ALLOWED_ORIGINS?: string;
}

interface PagesContext {
  request: Request;
  env: WorkerEnv;
}

const SESSION_COOKIE_NAME = 'zerihun_admin_session';
const SESSION_TTL_SECONDS = 60 * 60 * 12;
const MAX_APK_BYTES = 250 * 1024 * 1024;
const MAX_ICON_BYTES = 5 * 1024 * 1024;
const MAX_SCREENSHOTS = 6;
const R2_CATALOG_KEY = 'metadata/catalog.json';
const R2_REVIEWS_KEY = 'metadata/reviews.json';
const R2_REPORTS_KEY = 'metadata/reports.json';
const R2_DAILY_KEY = 'metadata/daily_downloads.json';
const R2_ADMIN_KEY = 'metadata/admin.json';

function isOriginAllowed(origin: string, env: WorkerEnv): boolean {
  const normalizedOrigin = origin.trim().replace(/\/+$/, '');
  const allowedList = (env.ALLOWED_ORIGINS || '')
    .split(',')
    .map((s) => s.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  for (const allowed of allowedList) {
    if (allowed === '*') continue; // Never allow wildcard * for credentialed admin endpoints
    if (allowed === normalizedOrigin) return true;
    // Allow explicit wildcard subdomain patterns like https://*.vercel.app
    if (allowed.startsWith('https://*.')) {
      const suffix = allowed.slice('https://*'.length); // ".vercel.app"
      if (normalizedOrigin.startsWith('https://') && normalizedOrigin.endsWith(suffix)) {
        return true;
      }
    }
  }
  return false;
}

function resolveCorsHeaders(request: Request, env: WorkerEnv): Record<string, string> {
  const origin = request.headers.get('origin');
  if (!origin) return {};

  let isSameHost = false;
  try {
    const reqHost = request.headers.get('x-forwarded-host') || request.headers.get('host');
    if (reqHost && new URL(origin).host === reqHost) {
      isSameHost = true;
    }
  } catch {
    isSameHost = false;
  }

  if (isSameHost || isOriginAllowed(origin, env)) {
    return {
      'Access-Control-Allow-Origin': origin,
      'Access-Control-Allow-Credentials': 'true',
      'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
      'Access-Control-Allow-Headers': 'Content-Type, X-Requested-With',
      Vary: 'Origin',
    };
  }
  return {};
}

function jsonResponse(
  data: unknown,
  status = 200,
  extraHeaders?: Record<string, string>,
  corsHeaders?: Record<string, string>
): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      'Content-Type': 'application/json; charset=utf-8',
      ...corsHeaders,
      ...extraHeaders,
    },
  });
}

function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'app-release'
  );
}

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

function isValidApkBytes(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0x50 && bytes[1] === 0x4b && bytes[2] === 0x03 && bytes[3] === 0x04;
}

function detectImageMime(bytes: Uint8Array): { mime: string; ext: string } | null {
  if (bytes.length < 12) return null;
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return { mime: 'image/png', ext: '.png' };
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }
  const riff = String.fromCharCode(bytes[0], bytes[1], bytes[2], bytes[3]);
  const webp = String.fromCharCode(bytes[8], bytes[9], bytes[10], bytes[11]);
  if (riff === 'RIFF' && webp === 'WEBP') {
    return { mime: 'image/webp', ext: '.webp' };
  }
  return null;
}

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function fromBase64Url(input: string): Uint8Array<ArrayBuffer> {
  const padded = input.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((input.length + 3) % 4);
  const binary = atob(padded);
  const buffer = new ArrayBuffer(binary.length);
  const out = new Uint8Array(buffer);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

function toHex(bytes: Uint8Array): string {
  return Array.from(bytes)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

async function sha256Hex(buffer: ArrayBuffer): Promise<string> {
  const digest = await crypto.subtle.digest('SHA-256', buffer);
  return toHex(new Uint8Array(digest));
}

function constantTimeEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a[i] ^ b[i];
  }
  return diff === 0;
}

async function hashPasswordPbkdf2(password: string): Promise<string> {
  const salt = crypto.getRandomValues(new Uint8Array(16));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return `pbkdf2:${toHex(salt)}:${toHex(new Uint8Array(derived))}`;
}

async function verifyPbkdf2(password: string, stored: string): Promise<boolean> {
  const parts = stored.split(':');
  if (parts.length !== 3 || parts[0] !== 'pbkdf2') return false;
  const saltMatches = parts[1].match(/.{2}/g);
  const hashMatches = parts[2].match(/.{2}/g);
  if (!saltMatches || !hashMatches) return false;
  const salt = new Uint8Array(saltMatches.map((h) => parseInt(h, 16)));
  const expected = new Uint8Array(hashMatches.map((h) => parseInt(h, 16)));
  const keyMaterial = await crypto.subtle.importKey(
    'raw',
    new TextEncoder().encode(password),
    'PBKDF2',
    false,
    ['deriveBits']
  );
  const derived = await crypto.subtle.deriveBits(
    { name: 'PBKDF2', salt, iterations: 100000, hash: 'SHA-256' },
    keyMaterial,
    256
  );
  return constantTimeEqual(expected, new Uint8Array(derived));
}

async function getSessionHmacKey(env: WorkerEnv): Promise<CryptoKey> {
  const secret = env.SESSION_SECRET?.trim();
  let keyMaterialBytes: Uint8Array<ArrayBuffer>;

  if (secret && secret.length >= 16) {
    const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(secret));
    keyMaterialBytes = new Uint8Array(digest);
  } else {
    const adminCred = env.ADMIN_PASSWORD_HASH?.trim() || env.ADMIN_PASSWORD?.trim();
    if (adminCred) {
      const digest = await crypto.subtle.digest(
        'SHA-256',
        new TextEncoder().encode(`zerihun-cf-session-v1:${adminCred}`)
      );
      keyMaterialBytes = new Uint8Array(digest);
    } else {
      // Persistent per-store fallback key inside R2 metadata so first-run setup works without SESSION_SECRET
      let storedSecret: string | null = null;
      const obj = await env.APK_BUCKET.get(R2_ADMIN_KEY);
      let existingJson: Record<string, unknown> = {};
      if (obj) {
        try {
          existingJson = JSON.parse(await obj.text()) as Record<string, unknown>;
          if (typeof existingJson.sessionSecret === 'string' && existingJson.sessionSecret.length >= 32) {
            storedSecret = existingJson.sessionSecret;
          }
        } catch {
          existingJson = {};
        }
      }
      if (!storedSecret) {
        storedSecret = toHex(crypto.getRandomValues(new Uint8Array(32)));
        await env.APK_BUCKET.put(
          R2_ADMIN_KEY,
          JSON.stringify({ ...existingJson, sessionSecret: storedSecret }),
          { httpMetadata: { contentType: 'application/json' } }
        );
      }
      const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(storedSecret));
      keyMaterialBytes = new Uint8Array(digest);
    }
  }

  return crypto.subtle.importKey(
    'raw',
    keyMaterialBytes,
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

async function signSessionToken(env: WorkerEnv): Promise<string> {
  const key = await getSessionHmacKey(env);
  const now = Math.floor(Date.now() / 1000);
  const nonce = toHex(crypto.getRandomValues(new Uint8Array(12)));
  const payload = JSON.stringify({ sub: 'admin', iat: now, exp: now + SESSION_TTL_SECONDS, nonce });
  const encodedPayload = toBase64Url(new TextEncoder().encode(payload));
  const sig = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(encodedPayload));
  return `${encodedPayload}.${toBase64Url(new Uint8Array(sig))}`;
}

async function verifySessionToken(env: WorkerEnv, token: string | undefined): Promise<boolean> {
  if (!token) return false;
  const key = await getSessionHmacKey(env);
  const dotIdx = token.indexOf('.');
  if (dotIdx <= 0) return false;
  const encodedPayload = token.slice(0, dotIdx);
  const providedSig = token.slice(dotIdx + 1);
  try {
    const validSig = await crypto.subtle.verify(
      'HMAC',
      key,
      fromBase64Url(providedSig),
      new TextEncoder().encode(encodedPayload)
    );
    if (!validSig) return false;
    const payload = JSON.parse(new TextDecoder().decode(fromBase64Url(encodedPayload))) as {
      sub?: string;
      exp?: number;
    };
    return payload.sub === 'admin' && typeof payload.exp === 'number' && payload.exp > Math.floor(Date.now() / 1000);
  } catch {
    return false;
  }
}

function parseCookies(header: string | null): Record<string, string> {
  const out: Record<string, string> = {};
  if (!header) return out;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const k = part.slice(0, idx).trim();
    const v = part.slice(idx + 1).trim();
    if (k) {
      try {
        out[k] = decodeURIComponent(v);
      } catch {
        out[k] = v;
      }
    }
  }
  return out;
}

function buildSessionCookie(token: string, maxAge: number): string {
  return `${SESSION_COOKIE_NAME}=${encodeURIComponent(token)}; HttpOnly; Secure; SameSite=None; Partitioned; Path=/; Max-Age=${maxAge}`;
}

function verifyCsrf(request: Request, env: WorkerEnv): boolean {
  const xrw = request.headers.get('x-requested-with');
  if (xrw && xrw.toLowerCase() === 'xmlhttprequest') return true;
  const origin = request.headers.get('origin');
  const host = request.headers.get('x-forwarded-host') || request.headers.get('host');
  if (origin && isOriginAllowed(origin, env)) return true;
  if (origin && host) {
    try {
      return new URL(origin).host === host;
    } catch {
      return false;
    }
  }
  return false;
}

function safeJsonParse<T>(raw: unknown, fallback: T): T {
  if (typeof raw !== 'string') return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function mapD1Row(row: Record<string, unknown>): AppRecord {
  const developer = String(row.developer);
  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    packageName: String(row.package_name),
    version: String(row.version),
    category: sanitizeCategory(row.category),
    summary: String(row.summary),
    description: String(row.description),
    developer,
    developerSlug: row.developer_slug ? String(row.developer_slug) : slugify(developer),
    minAndroid: String(row.min_android),
    featured: Boolean(row.featured),
    releaseNotes: String(row.release_notes),
    fileName: String(row.file_name),
    fileSize: Number(row.file_size),
    sha256: String(row.sha256),
    apkKey: String(row.apk_key),
    iconUrl: String(row.icon_url),
    iconKey: row.icon_key ? String(row.icon_key) : undefined,
    screenshots: safeJsonParse<string[]>(row.screenshots_json, []),
    screenshotKeys: safeJsonParse<string[]>(row.screenshot_keys_json, []),
    ratingAverage: Number(row.rating_average ?? 0),
    ratingCount: Number(row.rating_count ?? 0),
    versionHistory: safeJsonParse<VersionHistoryEntry[]>(row.version_history_json, []),
    downloads: Number(row.downloads),
    createdAt: String(row.created_at),
    updatedAt: String(row.updated_at),
  };
}

async function listAppsFromStore(env: WorkerEnv): Promise<AppRecord[]> {
  if (env.DB) {
    const { results } = await env.DB.prepare('SELECT * FROM apps ORDER BY updated_at DESC').all();
    return results.map(mapD1Row);
  }
  const obj = await env.APK_BUCKET.get(R2_CATALOG_KEY);
  if (!obj) return [];
  const parsed = JSON.parse(await obj.text()) as AppRecord[];
  return Array.isArray(parsed) ? parsed : [];
}

async function getAppFromStore(env: WorkerEnv, id: string): Promise<AppRecord | null> {
  if (env.DB) {
    const row = await env.DB.prepare('SELECT * FROM apps WHERE id = ? OR slug = ? LIMIT 1')
      .bind(id, id)
      .first();
    return row ? mapD1Row(row) : null;
  }
  const apps = await listAppsFromStore(env);
  return apps.find((a) => a.id === id || a.slug === id) ?? null;
}

async function saveAppToStore(env: WorkerEnv, record: AppRecord): Promise<void> {
  if (env.DB) {
    await env.DB.prepare(
      `INSERT INTO apps (id, slug, name, package_name, version, category, summary, description, developer, developer_slug, min_android, featured, release_notes, file_name, file_size, sha256, apk_key, icon_url, icon_key, screenshots_json, screenshot_keys_json, rating_average, rating_count, version_history_json, downloads, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
      .bind(
        record.id,
        record.slug,
        record.name,
        record.packageName,
        record.version,
        record.category,
        record.summary,
        record.description,
        record.developer,
        record.developerSlug,
        record.minAndroid,
        record.featured ? 1 : 0,
        record.releaseNotes,
        record.fileName,
        record.fileSize,
        record.sha256,
        record.apkKey,
        record.iconUrl,
        record.iconKey ?? null,
        JSON.stringify(record.screenshots),
        JSON.stringify(record.screenshotKeys ?? []),
        record.ratingAverage,
        record.ratingCount,
        JSON.stringify(record.versionHistory),
        record.downloads,
        record.createdAt,
        record.updatedAt
      )
      .run();
    return;
  }
  const apps = await listAppsFromStore(env);
  apps.unshift(record);
  await env.APK_BUCKET.put(R2_CATALOG_KEY, JSON.stringify(apps, null, 2), {
    httpMetadata: { contentType: 'application/json' },
  });
}

async function updateAppInStore(env: WorkerEnv, record: AppRecord): Promise<void> {
  if (env.DB) {
    await env.DB.prepare(
      `UPDATE apps SET slug=?, name=?, package_name=?, version=?, category=?, summary=?, description=?, developer=?, developer_slug=?, min_android=?, featured=?, release_notes=?, file_name=?, file_size=?, sha256=?, apk_key=?, icon_url=?, icon_key=?, screenshots_json=?, screenshot_keys_json=?, rating_average=?, rating_count=?, version_history_json=?, updated_at=? WHERE id=?`
    )
      .bind(
        record.slug,
        record.name,
        record.packageName,
        record.version,
        record.category,
        record.summary,
        record.description,
        record.developer,
        record.developerSlug,
        record.minAndroid,
        record.featured ? 1 : 0,
        record.releaseNotes,
        record.fileName,
        record.fileSize,
        record.sha256,
        record.apkKey,
        record.iconUrl,
        record.iconKey ?? null,
        JSON.stringify(record.screenshots),
        JSON.stringify(record.screenshotKeys ?? []),
        record.ratingAverage,
        record.ratingCount,
        JSON.stringify(record.versionHistory),
        record.updatedAt,
        record.id
      )
      .run();
    return;
  }
  const apps = await listAppsFromStore(env);
  const idx = apps.findIndex((a) => a.id === record.id);
  if (idx !== -1) {
    apps[idx] = record;
    await env.APK_BUCKET.put(R2_CATALOG_KEY, JSON.stringify(apps, null, 2), {
      httpMetadata: { contentType: 'application/json' },
    });
  }
}

async function incrementDownloadsInStore(env: WorkerEnv, id: string): Promise<void> {
  const day = new Date().toISOString().slice(0, 10);
  if (env.DB) {
    await env.DB.prepare('UPDATE apps SET downloads = downloads + 1 WHERE id = ?').bind(id).run();
    await env.DB.prepare(
      'INSERT INTO daily_downloads (day, downloads) VALUES (?, 1) ON CONFLICT(day) DO UPDATE SET downloads = downloads + 1'
    )
      .bind(day)
      .run();
    return;
  }
  const apps = await listAppsFromStore(env);
  const idx = apps.findIndex((a) => a.id === id);
  if (idx !== -1) {
    apps[idx].downloads += 1;
    await env.APK_BUCKET.put(R2_CATALOG_KEY, JSON.stringify(apps, null, 2), {
      httpMetadata: { contentType: 'application/json' },
    });
  }
  const dailyObj = await env.APK_BUCKET.get(R2_DAILY_KEY);
  const daily = dailyObj ? (JSON.parse(await dailyObj.text()) as Record<string, number>) : {};
  daily[day] = (daily[day] ?? 0) + 1;
  await env.APK_BUCKET.put(R2_DAILY_KEY, JSON.stringify(daily), {
    httpMetadata: { contentType: 'application/json' },
  });
}

async function deleteAppFromStore(env: WorkerEnv, id: string): Promise<void> {
  if (env.DB) {
    await env.DB.prepare('DELETE FROM apps WHERE id = ?').bind(id).run();
    await env.DB.prepare('DELETE FROM reviews WHERE app_id = ?').bind(id).run();
    await env.DB.prepare('DELETE FROM reports WHERE app_id = ?').bind(id).run();
    return;
  }
  const apps = await listAppsFromStore(env);
  await env.APK_BUCKET.put(
    R2_CATALOG_KEY,
    JSON.stringify(apps.filter((a) => a.id !== id), null, 2),
    { httpMetadata: { contentType: 'application/json' } }
  );
}

async function listReviewsFromStore(env: WorkerEnv, appId?: string): Promise<ReviewRecord[]> {
  if (env.DB) {
    const query = appId
      ? env.DB.prepare('SELECT * FROM reviews WHERE app_id = ? ORDER BY created_at DESC').bind(appId)
      : env.DB.prepare('SELECT * FROM reviews ORDER BY created_at DESC');
    const { results } = await query.all();
    return results.map((r) => ({
      id: String(r.id),
      appId: String(r.app_id),
      authorName: String(r.author_name),
      rating: Number(r.rating),
      title: String(r.title),
      comment: String(r.comment),
      createdAt: String(r.created_at),
    }));
  }
  const obj = await env.APK_BUCKET.get(R2_REVIEWS_KEY);
  const all = obj ? (JSON.parse(await obj.text()) as ReviewRecord[]) : [];
  return appId ? all.filter((r) => r.appId === appId) : all;
}

async function addReviewToStore(env: WorkerEnv, app: AppRecord, review: ReviewRecord): Promise<AppRecord> {
  if (env.DB) {
    await env.DB.prepare(
      'INSERT INTO reviews (id, app_id, author_name, rating, title, comment, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(
        review.id,
        review.appId,
        review.authorName,
        review.rating,
        review.title,
        review.comment,
        review.createdAt
      )
      .run();
    const allForApp = await listReviewsFromStore(env, app.id);
    const avg =
      allForApp.length > 0
        ? Number((allForApp.reduce((s, r) => s + r.rating, 0) / allForApp.length).toFixed(1))
        : 0;
    const updated = { ...app, ratingAverage: avg, ratingCount: allForApp.length };
    await updateAppInStore(env, updated);
    return updated;
  }

  const all = await listReviewsFromStore(env);
  all.unshift(review);
  await env.APK_BUCKET.put(R2_REVIEWS_KEY, JSON.stringify(all, null, 2), {
    httpMetadata: { contentType: 'application/json' },
  });
  const forApp = all.filter((r) => r.appId === app.id);
  const avg =
    forApp.length > 0 ? Number((forApp.reduce((s, r) => s + r.rating, 0) / forApp.length).toFixed(1)) : 0;
  const updated = { ...app, ratingAverage: avg, ratingCount: forApp.length };
  await updateAppInStore(env, updated);
  return updated;
}

async function listReportsFromStore(env: WorkerEnv): Promise<ReportRecord[]> {
  if (env.DB) {
    const { results } = await env.DB.prepare('SELECT * FROM reports ORDER BY created_at DESC').all();
    return results.map((r) => ({
      id: String(r.id),
      appId: String(r.app_id),
      appName: String(r.app_name),
      reason: sanitizeReportReason(r.reason),
      details: String(r.details),
      reporterEmail: r.reporter_email ? String(r.reporter_email) : undefined,
      status: (r.status === 'resolved' || r.status === 'dismissed' ? r.status : 'open') as ReportRecord['status'],
      createdAt: String(r.created_at),
    }));
  }
  const obj = await env.APK_BUCKET.get(R2_REPORTS_KEY);
  return obj ? (JSON.parse(await obj.text()) as ReportRecord[]) : [];
}

async function addReportToStore(env: WorkerEnv, report: ReportRecord): Promise<void> {
  if (env.DB) {
    await env.DB.prepare(
      'INSERT INTO reports (id, app_id, app_name, reason, details, reporter_email, status, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    )
      .bind(
        report.id,
        report.appId,
        report.appName,
        report.reason,
        report.details,
        report.reporterEmail ?? null,
        report.status,
        report.createdAt
      )
      .run();
    return;
  }
  const all = await listReportsFromStore(env);
  all.unshift(report);
  await env.APK_BUCKET.put(R2_REPORTS_KEY, JSON.stringify(all, null, 2), {
    httpMetadata: { contentType: 'application/json' },
  });
}

async function updateReportStatusInStore(
  env: WorkerEnv,
  reportId: string,
  status: 'open' | 'resolved' | 'dismissed'
): Promise<ReportRecord | null> {
  if (env.DB) {
    await env.DB.prepare('UPDATE reports SET status = ? WHERE id = ?').bind(status, reportId).run();
    const all = await listReportsFromStore(env);
    return all.find((r) => r.id === reportId) ?? null;
  }
  const all = await listReportsFromStore(env);
  const idx = all.findIndex((r) => r.id === reportId);
  if (idx === -1) return null;
  all[idx] = { ...all[idx], status };
  await env.APK_BUCKET.put(R2_REPORTS_KEY, JSON.stringify(all, null, 2), {
    httpMetadata: { contentType: 'application/json' },
  });
  return all[idx];
}

async function getDailyDownloadsMap(env: WorkerEnv): Promise<Record<string, number>> {
  if (env.DB) {
    const { results } = await env.DB.prepare('SELECT day, downloads FROM daily_downloads').all();
    const out: Record<string, number> = {};
    for (const r of results) {
      out[String(r.day)] = Number(r.downloads);
    }
    return out;
  }
  const obj = await env.APK_BUCKET.get(R2_DAILY_KEY);
  return obj ? (JSON.parse(await obj.text()) as Record<string, number>) : {};
}

async function getClaimedAdminHash(env: WorkerEnv): Promise<string | null> {
  if (env.DB) {
    const row = await env.DB.prepare('SELECT password_hash FROM admin_config WHERE id = ? LIMIT 1')
      .bind('primary')
      .first<{ password_hash: string }>();
    return row?.password_hash ?? null;
  }
  const obj = await env.APK_BUCKET.get(R2_ADMIN_KEY);
  if (!obj) return null;
  const parsed = JSON.parse(await obj.text()) as { passwordHash?: string };
  return parsed.passwordHash ?? null;
}

async function setClaimedAdminHash(env: WorkerEnv, hash: string): Promise<void> {
  if (env.DB) {
    await env.DB.prepare('INSERT INTO admin_config (id, password_hash, updated_at) VALUES (?, ?, ?)')
      .bind('primary', hash, new Date().toISOString())
      .run();
    return;
  }
  await env.APK_BUCKET.put(
    R2_ADMIN_KEY,
    JSON.stringify({ passwordHash: hash, updatedAt: new Date().toISOString() }),
    { httpMetadata: { contentType: 'application/json' } }
  );
}

export async function handleApiRequest(request: Request, env: WorkerEnv): Promise<Response> {
  const corsHeaders = resolveCorsHeaders(request, env);
  try {
    const method = request.method.toUpperCase();

    if (method === 'OPTIONS') {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (!env.APK_BUCKET) {
      return jsonResponse({ error: 'R2 APK_BUCKET binding is not configured.' }, 500, undefined, corsHeaders);
    }

  const url = new URL(request.url);
  const pathname = url.pathname;

  if (pathname === '/api/health' && method === 'GET') {
    const apps = await listAppsFromStore(env);
    return jsonResponse({ ok: true, storage: 'r2', count: apps.length }, 200, undefined, corsHeaders);
  }

  if (pathname === '/api/apps' && method === 'GET') {
    let apps = await listAppsFromStore(env);
    const q = (url.searchParams.get('q') || '').trim().toLowerCase();
    const category = (url.searchParams.get('category') || '').trim();
    const featured = url.searchParams.get('featured') === 'true';
    const minRating = Number(url.searchParams.get('minRating') || 0);
    const sort = url.searchParams.get('sort') || 'latest';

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
    if (category && category !== 'All') apps = apps.filter((a) => a.category === category);
    if (featured) apps = apps.filter((a) => a.featured);
    if (Number.isFinite(minRating) && minRating > 0) apps = apps.filter((a) => a.ratingAverage >= minRating);
    if (sort === 'downloads') apps.sort((a, b) => b.downloads - a.downloads);
    else if (sort === 'rating') apps.sort((a, b) => b.ratingAverage - a.ratingAverage);
    else if (sort === 'name') apps.sort((a, b) => a.name.localeCompare(b.name));
    else apps.sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime());

    return jsonResponse({ apps, categories: APP_CATEGORIES }, 200, undefined, corsHeaders);
  }

  const appDetailMatch = pathname.match(/^\/api\/apps\/([^/]+)$/);
  if (appDetailMatch && method === 'GET') {
    const app = await getAppFromStore(env, decodeURIComponent(appDetailMatch[1]));
    if (!app) return jsonResponse({ error: 'Application not found.' }, 404, undefined, corsHeaders);
    return jsonResponse({ app }, 200, undefined, corsHeaders);
  }

  const appIconMatch = pathname.match(/^\/api\/apps\/([^/]+)\/icon$/);
  if (appIconMatch && method === 'GET') {
    const app = await getAppFromStore(env, decodeURIComponent(appIconMatch[1]));
    if (!app || !app.iconKey) return new Response(null, { status: 404, headers: corsHeaders });
    const iconObj = await env.APK_BUCKET.get(`icons/${app.iconKey}`);
    if (!iconObj) return new Response(null, { status: 404, headers: corsHeaders });
    return new Response(iconObj.body, {
      headers: {
        'Content-Type': iconObj.httpMetadata?.contentType || 'image/png',
        'Cache-Control': 'public, max-age=3600',
        ...corsHeaders,
      },
    });
  }

  const appShotMatch = pathname.match(/^\/api\/apps\/([^/]+)\/screenshots\/([^/]+)$/);
  if (appShotMatch && method === 'GET') {
    const key = decodeURIComponent(appShotMatch[2]);
    const shotObj = await env.APK_BUCKET.get(`screenshots/${key}`);
    if (!shotObj) return new Response(null, { status: 404, headers: corsHeaders });
    return new Response(shotObj.body, {
      headers: {
        'Content-Type': shotObj.httpMetadata?.contentType || 'image/png',
        'Cache-Control': 'public, max-age=3600',
        ...corsHeaders,
      },
    });
  }

  const appDownloadMatch = pathname.match(/^\/api\/apps\/([^/]+)\/download$/);
  if (appDownloadMatch && method === 'GET') {
    const app = await getAppFromStore(env, decodeURIComponent(appDownloadMatch[1]));
    if (!app) return jsonResponse({ error: 'Requested APK application was not found.' }, 404, undefined, corsHeaders);

    const apkObj = await env.APK_BUCKET.get(`apks/${app.apkKey}`);
    if (!apkObj) return jsonResponse({ error: 'APK binary is unavailable in R2 storage.' }, 404, undefined, corsHeaders);

    await incrementDownloadsInStore(env, app.id);

    const safeName = `${slugify(app.name)}-v${app.version.replace(/[^a-zA-Z0-9._-]/g, '')}.apk`;
    return new Response(apkObj.body, {
      headers: {
        'Content-Type': 'application/vnd.android.package-archive',
        'Content-Disposition': `attachment; filename="${safeName}"`,
        'Content-Length': String(apkObj.size),
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'no-store',
        ...corsHeaders,
      },
    });
  }

  const appReviewsMatch = pathname.match(/^\/api\/apps\/([^/]+)\/reviews$/);
  if (appReviewsMatch) {
    const appId = decodeURIComponent(appReviewsMatch[1]);
    const app = await getAppFromStore(env, appId);
    if (!app) return jsonResponse({ error: 'Application not found.' }, 404, undefined, corsHeaders);

    if (method === 'GET') {
      const reviews = await listReviewsFromStore(env, app.id);
      return jsonResponse(
        { reviews, averageRating: app.ratingAverage, totalReviews: app.ratingCount },
        200,
        undefined,
        corsHeaders
      );
    }

    if (method === 'POST') {
      if (!verifyCsrf(request, env)) {
        return jsonResponse({ error: 'Cross-origin request verification failed.' }, 403, undefined, corsHeaders);
      }
      const body = (await request.json().catch(() => ({}))) as {
        authorName?: string;
        rating?: number;
        title?: string;
        comment?: string;
      };
      const authorName = typeof body.authorName === 'string' ? body.authorName.trim() : '';
      const title = typeof body.title === 'string' ? body.title.trim() : '';
      const comment = typeof body.comment === 'string' ? body.comment.trim() : '';
      const rating = Number(body.rating);
      if (authorName.length < 2 || authorName.length > 60) {
        return jsonResponse({ error: 'Display name must be 2–60 characters.' }, 400, undefined, corsHeaders);
      }
      if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
        return jsonResponse({ error: 'Rating must be between 1 and 5 stars.' }, 400, undefined, corsHeaders);
      }
      if (comment.length < 5 || comment.length > 1000) {
        return jsonResponse({ error: 'Review comment must be 5–1000 characters.' }, 400, undefined, corsHeaders);
      }
      const review: ReviewRecord = {
        id: `rev-${toHex(crypto.getRandomValues(new Uint8Array(5)))}`,
        appId: app.id,
        authorName,
        rating,
        title: title.slice(0, 100) || `${rating}-Star Review`,
        comment,
        createdAt: new Date().toISOString(),
      };
      const updatedApp = await addReviewToStore(env, app, review);
      return jsonResponse({ review, app: updatedApp }, 201, undefined, corsHeaders);
    }
  }

  const appReportMatch = pathname.match(/^\/api\/apps\/([^/]+)\/report$/);
  if (appReportMatch && method === 'POST') {
    if (!verifyCsrf(request, env)) {
      return jsonResponse({ error: 'Cross-origin request verification failed.' }, 403, undefined, corsHeaders);
    }
    const app = await getAppFromStore(env, decodeURIComponent(appReportMatch[1]));
    if (!app) return jsonResponse({ error: 'Application not found.' }, 404, undefined, corsHeaders);
    const body = (await request.json().catch(() => ({}))) as {
      reason?: string;
      details?: string;
      reporterEmail?: string;
    };
    const details = typeof body.details === 'string' ? body.details.trim() : '';
    const reporterEmail = typeof body.reporterEmail === 'string' ? body.reporterEmail.trim().slice(0, 120) : undefined;
    if (details.length < 10 || details.length > 1000) {
      return jsonResponse({ error: 'Please describe the issue in at least 10 characters.' }, 400, undefined, corsHeaders);
    }
    const report: ReportRecord = {
      id: `rep-${toHex(crypto.getRandomValues(new Uint8Array(5)))}`,
      appId: app.id,
      appName: app.name,
      reason: sanitizeReportReason(body.reason),
      details,
      reporterEmail: reporterEmail || undefined,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    await addReportToStore(env, report);
    return jsonResponse({ report }, 201, undefined, corsHeaders);
  }

  if (pathname === '/api/developers' && method === 'GET') {
    const apps = await listAppsFromStore(env);
    const bySlug = new Map<string, AppRecord[]>();
    for (const app of apps) {
      const key = app.developerSlug || slugify(app.developer);
      const list = bySlug.get(key) ?? [];
      list.push(app);
      bySlug.set(key, list);
    }
    const developers: DeveloperProfile[] = [];
    for (const [slug, devApps] of bySlug.entries()) {
      const rated = devApps.filter((a) => a.ratingCount > 0);
      developers.push({
        developer: devApps[0].developer,
        developerSlug: slug,
        appCount: devApps.length,
        totalDownloads: devApps.reduce((s, a) => s + a.downloads, 0),
        averageRating:
          rated.length > 0
            ? Number((rated.reduce((s, a) => s + a.ratingAverage, 0) / rated.length).toFixed(1))
            : 0,
        categories: Array.from(new Set(devApps.map((a) => a.category))),
        apps: devApps.sort((a, b) => b.downloads - a.downloads),
      });
    }
    return jsonResponse(
      { developers: developers.sort((a, b) => b.totalDownloads - a.totalDownloads) },
      200,
      undefined,
      corsHeaders
    );
  }

  const devSlugMatch = pathname.match(/^\/api\/developers\/([^/]+)$/);
  if (devSlugMatch && method === 'GET') {
    const targetSlug = decodeURIComponent(devSlugMatch[1]).toLowerCase();
    const apps = await listAppsFromStore(env);
    const devApps = apps.filter((a) => (a.developerSlug || slugify(a.developer)) === targetSlug);
    if (devApps.length === 0) {
      return jsonResponse({ error: 'Developer profile not found.' }, 404, undefined, corsHeaders);
    }
    const rated = devApps.filter((a) => a.ratingCount > 0);
    const profile: DeveloperProfile = {
      developer: devApps[0].developer,
      developerSlug: targetSlug,
      appCount: devApps.length,
      totalDownloads: devApps.reduce((s, a) => s + a.downloads, 0),
      averageRating:
        rated.length > 0
          ? Number((rated.reduce((s, a) => s + a.ratingAverage, 0) / rated.length).toFixed(1))
          : 0,
      categories: Array.from(new Set(devApps.map((a) => a.category))),
      apps: devApps.sort((a, b) => b.downloads - a.downloads),
    };
    return jsonResponse({ developer: profile }, 200, undefined, corsHeaders);
  }

  // --- Admin Auth ---

  if (pathname === '/api/admin/session' && method === 'GET') {
    const envConfigured = Boolean(env.ADMIN_PASSWORD?.trim() || env.ADMIN_PASSWORD_HASH?.trim());
    const claimedHash = envConfigured ? null : await getClaimedAdminHash(env);
    const setupRequired = !envConfigured && !claimedHash;
    const cookies = parseCookies(request.headers.get('cookie'));
    const authenticated = await verifySessionToken(env, cookies[SESSION_COOKIE_NAME]);
    return jsonResponse(
      { authenticated, setupRequired, authSource: envConfigured ? 'env' : claimedHash ? 'claimed' : 'unclaimed' },
      200,
      undefined,
      corsHeaders
    );
  }

  if (pathname === '/api/admin/bootstrap' && method === 'POST') {
    if (!verifyCsrf(request, env)) {
      return jsonResponse({ error: 'Cross-origin request verification failed.' }, 403, undefined, corsHeaders);
    }
    const envConfigured = Boolean(env.ADMIN_PASSWORD?.trim() || env.ADMIN_PASSWORD_HASH?.trim());
    const claimed = await getClaimedAdminHash(env);
    if (envConfigured || claimed) {
      return jsonResponse({ error: 'Administrator credentials are already configured.' }, 409, undefined, corsHeaders);
    }
    const body = (await request.json().catch(() => ({}))) as { password?: string };
    const password = typeof body.password === 'string' ? body.password : '';
    if (password.length < 8) {
      return jsonResponse({ error: 'Administrator password must be at least 8 characters.' }, 400, undefined, corsHeaders);
    }
    const hash = await hashPasswordPbkdf2(password);
    await setClaimedAdminHash(env, hash);
    const token = await signSessionToken(env);
    return jsonResponse(
      { authenticated: true },
      201,
      { 'Set-Cookie': buildSessionCookie(token, SESSION_TTL_SECONDS) },
      corsHeaders
    );
  }

  if (pathname === '/api/admin/login' && method === 'POST') {
    if (!verifyCsrf(request, env)) {
      return jsonResponse({ error: 'Cross-origin request verification failed.' }, 403, undefined, corsHeaders);
    }
    const body = (await request.json().catch(() => ({}))) as { password?: string };
    const password = typeof body.password === 'string' ? body.password : '';
    let valid = false;

    if (env.ADMIN_PASSWORD_HASH?.trim()) {
      valid = await verifyPbkdf2(password, env.ADMIN_PASSWORD_HASH.trim());
    } else if (env.ADMIN_PASSWORD?.trim()) {
      const a = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(password)));
      const b = new Uint8Array(
        await crypto.subtle.digest('SHA-256', new TextEncoder().encode(env.ADMIN_PASSWORD.trim()))
      );
      valid = constantTimeEqual(a, b);
    } else {
      const claimed = await getClaimedAdminHash(env);
      if (!claimed) {
        return jsonResponse({ error: 'First-time administrator password setup is required.' }, 400, undefined, corsHeaders);
      }
      valid = await verifyPbkdf2(password, claimed);
    }

    if (!valid) {
      return jsonResponse({ error: 'Invalid administrator password.' }, 401, undefined, corsHeaders);
    }
    const token = await signSessionToken(env);
    return jsonResponse(
      { authenticated: true },
      200,
      { 'Set-Cookie': buildSessionCookie(token, SESSION_TTL_SECONDS) },
      corsHeaders
    );
  }

  if (pathname === '/api/admin/logout' && method === 'POST') {
    if (!verifyCsrf(request, env)) {
      return jsonResponse({ error: 'Cross-origin request verification failed.' }, 403, undefined, corsHeaders);
    }
    return jsonResponse(
      { authenticated: false },
      200,
      { 'Set-Cookie': buildSessionCookie('', 0) },
      corsHeaders
    );
  }

  if (pathname.startsWith('/api/admin/')) {
    const cookies = parseCookies(request.headers.get('cookie'));
    const authenticated = await verifySessionToken(env, cookies[SESSION_COOKIE_NAME]);
    if (!authenticated) {
      return jsonResponse({ error: 'Administrator authentication required.' }, 401, undefined, corsHeaders);
    }
    if (method !== 'GET' && !verifyCsrf(request, env)) {
      return jsonResponse({ error: 'Cross-origin request verification failed.' }, 403, undefined, corsHeaders);
    }

    if (pathname === '/api/admin/stats' && method === 'GET') {
      const [apps, reviews, reports, dailyMap] = await Promise.all([
        listAppsFromStore(env),
        listReviewsFromStore(env),
        listReportsFromStore(env),
        getDailyDownloadsMap(env),
      ]);
      const categories: Record<string, { count: number; downloads: number }> = {};
      for (const a of apps) {
        const prev = categories[a.category] ?? { count: 0, downloads: 0 };
        categories[a.category] = { count: prev.count + 1, downloads: prev.downloads + a.downloads };
      }
      const ratedApps = apps.filter((a) => a.ratingCount > 0);
      const averageStoreRating =
        ratedApps.length > 0
          ? Number((ratedApps.reduce((s, a) => s + a.ratingAverage, 0) / ratedApps.length).toFixed(1))
          : 0;
      const dailyDownloads: Array<{ date: string; downloads: number }> = [];
      for (let d = 13; d >= 0; d--) {
        const dt = new Date(Date.now() - d * 86400000).toISOString().slice(0, 10);
        dailyDownloads.push({ date: dt, downloads: dailyMap[dt] ?? 0 });
      }
      return jsonResponse(
        {
          totalApps: apps.length,
          totalDownloads: apps.reduce((s, a) => s + a.downloads, 0),
          totalStorageBytes: apps.reduce((s, a) => s + a.fileSize, 0),
          featuredCount: apps.filter((a) => a.featured).length,
          totalReviews: reviews.length,
          openReportsCount: reports.filter((r) => r.status === 'open').length,
          averageStoreRating,
          categories,
          dailyDownloads,
          topApps: [...apps].sort((a, b) => b.downloads - a.downloads).slice(0, 5),
          recentApps: [...apps]
            .sort((a, b) => new Date(b.updatedAt).getTime() - new Date(a.updatedAt).getTime())
            .slice(0, 5),
          reports: reports.slice(0, 30),
        },
        200,
        undefined,
        corsHeaders
      );
    }

    const reportPatchMatch = pathname.match(/^\/api\/admin\/reports\/([^/]+)$/);
    if (reportPatchMatch && method === 'PATCH') {
      const body = (await request.json().catch(() => ({}))) as { status?: string };
      if (body.status !== 'open' && body.status !== 'resolved' && body.status !== 'dismissed') {
        return jsonResponse({ error: 'Invalid report status.' }, 400, undefined, corsHeaders);
      }
      const updated = await updateReportStatusInStore(env, decodeURIComponent(reportPatchMatch[1]), body.status);
      if (!updated) return jsonResponse({ error: 'Report not found.' }, 404, undefined, corsHeaders);
      return jsonResponse({ report: updated }, 200, undefined, corsHeaders);
    }

    if (pathname === '/api/admin/apps' && method === 'POST') {
      const formData = await request.formData();
      const apk = formData.get('apk');
      const icon = formData.get('icon');
      const screenshotEntries = formData.getAll('screenshots');

      if (!(apk instanceof File)) {
        return jsonResponse({ error: 'An Android .apk file is required.' }, 400, undefined, corsHeaders);
      }
      if (!apk.name.toLowerCase().endsWith('.apk')) {
        return jsonResponse({ error: 'Invalid file extension. Only .apk packages are allowed.' }, 400, undefined, corsHeaders);
      }
      if (apk.size === 0 || apk.size > MAX_APK_BYTES) {
        return jsonResponse({ error: 'APK file size must be between 1 byte and 250 MB.' }, 400, undefined, corsHeaders);
      }
      const apkBuffer = await apk.arrayBuffer();
      if (!isValidApkBytes(new Uint8Array(apkBuffer))) {
        return jsonResponse({ error: 'Uploaded file is not a valid Android APK archive.' }, 400, undefined, corsHeaders);
      }

      const name = String(formData.get('name') || '').trim();
      const packageName = String(formData.get('packageName') || '').trim();
      const version = String(formData.get('version') || '').trim();
      const summary = String(formData.get('summary') || '').trim();
      const developer = String(formData.get('developer') || '').trim() || 'Zerihun Verified Publisher';
      if (!name || !packageName || !version || !summary) {
        return jsonResponse({ error: 'Application name, package ID, version, and summary are required.' }, 400, undefined, corsHeaders);
      }

      const id = `${slugify(name)}-${toHex(crypto.getRandomValues(new Uint8Array(3)))}`;
      const apkKey = `${id}-${Date.now()}.apk`;
      await env.APK_BUCKET.put(`apks/${apkKey}`, apkBuffer, {
        httpMetadata: { contentType: 'application/vnd.android.package-archive' },
      });

      let iconKey: string | undefined;
      let iconUrl = '/pwa-512x512.png';

      if (icon instanceof File && icon.size > 0) {
        if (icon.size > MAX_ICON_BYTES) {
          await env.APK_BUCKET.delete(`apks/${apkKey}`);
          return jsonResponse({ error: 'App icon must be under 5 MB.' }, 400, undefined, corsHeaders);
        }
        const iconBuffer = await icon.arrayBuffer();
        const detected = detectImageMime(new Uint8Array(iconBuffer));
        if (!detected) {
          await env.APK_BUCKET.delete(`apks/${apkKey}`);
          return jsonResponse({ error: 'App icon must be a valid PNG, JPEG, or WEBP image.' }, 400, undefined, corsHeaders);
        }
        iconKey = `${id}-icon-${Date.now()}${detected.ext}`;
        await env.APK_BUCKET.put(`icons/${iconKey}`, iconBuffer, {
          httpMetadata: { contentType: detected.mime },
        });
        iconUrl = `/api/apps/${id}/icon?t=${Date.now()}`;
      }

      const screenshotKeys: string[] = [];
      const screenshots: string[] = [];
      for (let i = 0; i < Math.min(MAX_SCREENSHOTS, screenshotEntries.length); i++) {
        const entry = screenshotEntries[i];
        if (!(entry instanceof File) || entry.size === 0 || entry.size > MAX_ICON_BYTES) continue;
        const shotBuf = await entry.arrayBuffer();
        const detected = detectImageMime(new Uint8Array(shotBuf));
        if (!detected) continue;
        const sKey = `${id}-shot-${Date.now()}-${i}${detected.ext}`;
        await env.APK_BUCKET.put(`screenshots/${sKey}`, shotBuf, {
          httpMetadata: { contentType: detected.mime },
        });
        screenshotKeys.push(sKey);
        screenshots.push(`/api/apps/${id}/screenshots/${sKey}`);
      }

      const now = new Date().toISOString();
      const releaseNotes = String(formData.get('releaseNotes') || '').trim() || `Initial release v${version}.`;

      const record: AppRecord = {
        id,
        slug: slugify(name),
        name,
        packageName,
        version,
        category: sanitizeCategory(formData.get('category')),
        summary,
        description: String(formData.get('description') || '').trim() || summary,
        developer,
        developerSlug: slugify(developer),
        minAndroid: String(formData.get('minAndroid') || '').trim() || 'Android 9.0+',
        featured: formData.get('featured') === 'true',
        releaseNotes,
        fileName: `${slugify(name)}-v${version}.apk`,
        fileSize: apk.size,
        sha256: await sha256Hex(apkBuffer),
        apkKey,
        iconUrl,
        iconKey,
        screenshots,
        screenshotKeys,
        ratingAverage: 0,
        ratingCount: 0,
        versionHistory: [{ version, releaseNotes, fileSize: apk.size, updatedAt: now }],
        downloads: 0,
        createdAt: now,
        updatedAt: now,
      };

      await saveAppToStore(env, record);
      return jsonResponse({ app: record }, 201, undefined, corsHeaders);
    }

    const adminAppMatch = pathname.match(/^\/api\/admin\/apps\/([^/]+)$/);
    if (adminAppMatch && method === 'PUT') {
      const id = decodeURIComponent(adminAppMatch[1]);
      const existing = await getAppFromStore(env, id);
      if (!existing) return jsonResponse({ error: 'Application not found.' }, 404, undefined, corsHeaders);

      const formData = await request.formData();
      const apk = formData.get('apk');
      const icon = formData.get('icon');
      const screenshotEntries = formData.getAll('screenshots');

      let nextApkKey = existing.apkKey;
      let nextFileSize = existing.fileSize;
      let nextSha256 = existing.sha256;
      let oldApkToDelete: string | null = null;

      if (apk instanceof File && apk.size > 0) {
        if (!apk.name.toLowerCase().endsWith('.apk')) {
          return jsonResponse({ error: 'Invalid file extension. Only .apk packages are allowed.' }, 400, undefined, corsHeaders);
        }
        if (apk.size > MAX_APK_BYTES) {
          return jsonResponse({ error: 'APK file exceeds 250 MB limit.' }, 400, undefined, corsHeaders);
        }
        const apkBuffer = await apk.arrayBuffer();
        if (!isValidApkBytes(new Uint8Array(apkBuffer))) {
          return jsonResponse({ error: 'Uploaded file is not a valid Android APK archive.' }, 400, undefined, corsHeaders);
        }
        nextApkKey = `${existing.id}-${Date.now()}.apk`;
        await env.APK_BUCKET.put(`apks/${nextApkKey}`, apkBuffer, {
          httpMetadata: { contentType: 'application/vnd.android.package-archive' },
        });
        nextFileSize = apk.size;
        nextSha256 = await sha256Hex(apkBuffer);
        oldApkToDelete = existing.apkKey;
      }

      let nextIconKey = existing.iconKey;
      let nextIconUrl = existing.iconUrl;
      let oldIconToDelete: string | undefined;

      if (icon instanceof File && icon.size > 0) {
        if (icon.size > MAX_ICON_BYTES) {
          return jsonResponse({ error: 'App icon must be under 5 MB.' }, 400, undefined, corsHeaders);
        }
        const iconBuffer = await icon.arrayBuffer();
        const detected = detectImageMime(new Uint8Array(iconBuffer));
        if (!detected) {
          return jsonResponse({ error: 'App icon must be a valid PNG, JPEG, or WEBP image.' }, 400, undefined, corsHeaders);
        }
        nextIconKey = `${existing.id}-icon-${Date.now()}${detected.ext}`;
        await env.APK_BUCKET.put(`icons/${nextIconKey}`, iconBuffer, {
          httpMetadata: { contentType: detected.mime },
        });
        nextIconUrl = `/api/apps/${existing.id}/icon?t=${Date.now()}`;
        oldIconToDelete = existing.iconKey;
      }

      let nextScreenshotKeys = existing.screenshotKeys ?? [];
      let nextScreenshots = existing.screenshots ?? [];
      let oldShotsToDelete: string[] | undefined;

      const validShots = screenshotEntries.filter((e): e is File => e instanceof File && e.size > 0);
      if (validShots.length > 0) {
        const upKeys: string[] = [];
        const upUrls: string[] = [];
        for (let i = 0; i < Math.min(MAX_SCREENSHOTS, validShots.length); i++) {
          const sf = validShots[i];
          if (sf.size > MAX_ICON_BYTES) continue;
          const shotBuf = await sf.arrayBuffer();
          const detected = detectImageMime(new Uint8Array(shotBuf));
          if (!detected) continue;
          const sKey = `${existing.id}-shot-${Date.now()}-${i}${detected.ext}`;
          await env.APK_BUCKET.put(`screenshots/${sKey}`, shotBuf, {
            httpMetadata: { contentType: detected.mime },
          });
          upKeys.push(sKey);
          upUrls.push(`/api/apps/${existing.id}/screenshots/${sKey}`);
        }
        if (upUrls.length > 0) {
          oldShotsToDelete = existing.screenshotKeys;
          nextScreenshotKeys = upKeys;
          nextScreenshots = upUrls;
        }
      }

      const nextName = String(formData.get('name') || '').trim() || existing.name;
      const nextVersion = String(formData.get('version') || '').trim() || existing.version;
      const nextDeveloper = String(formData.get('developer') || '').trim() || existing.developer;
      const nextReleaseNotes = String(formData.get('releaseNotes') || '').trim() || existing.releaseNotes;
      const featuredRaw = formData.get('featured');
      const now = new Date().toISOString();

      const history = Array.isArray(existing.versionHistory) ? [...existing.versionHistory] : [];
      if (nextVersion !== existing.version || Boolean(oldApkToDelete)) {
        history.unshift({
          version: nextVersion,
          releaseNotes: nextReleaseNotes,
          fileSize: nextFileSize,
          updatedAt: now,
        });
      }

      const updated: AppRecord = {
        ...existing,
        name: nextName,
        slug: slugify(nextName),
        packageName: String(formData.get('packageName') || '').trim() || existing.packageName,
        version: nextVersion,
        category: formData.get('category') ? sanitizeCategory(formData.get('category')) : existing.category,
        summary: String(formData.get('summary') || '').trim() || existing.summary,
        description: String(formData.get('description') || '').trim() || existing.description,
        developer: nextDeveloper,
        developerSlug: slugify(nextDeveloper),
        minAndroid: String(formData.get('minAndroid') || '').trim() || existing.minAndroid,
        featured: featuredRaw !== null ? featuredRaw === 'true' : existing.featured,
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

      await updateAppInStore(env, updated);
      if (oldApkToDelete) await env.APK_BUCKET.delete(`apks/${oldApkToDelete}`);
      if (oldIconToDelete) await env.APK_BUCKET.delete(`icons/${oldIconToDelete}`);
      if (oldShotsToDelete) {
        for (const sKey of oldShotsToDelete) {
          await env.APK_BUCKET.delete(`screenshots/${sKey}`);
        }
      }
      return jsonResponse({ app: updated }, 200, undefined, corsHeaders);
    }

    if (adminAppMatch && method === 'DELETE') {
      const id = decodeURIComponent(adminAppMatch[1]);
      const existing = await getAppFromStore(env, id);
      if (!existing) return jsonResponse({ error: 'Application not found.' }, 404, undefined, corsHeaders);
      await deleteAppFromStore(env, existing.id);
      await env.APK_BUCKET.delete(`apks/${existing.apkKey}`);
      if (existing.iconKey) await env.APK_BUCKET.delete(`icons/${existing.iconKey}`);
      if (existing.screenshotKeys) {
        for (const sKey of existing.screenshotKeys) {
          await env.APK_BUCKET.delete(`screenshots/${sKey}`);
        }
      }
      return jsonResponse({ deleted: true, id: existing.id }, 200, undefined, corsHeaders);
    }
  }

    return jsonResponse({ error: 'API route not found.' }, 404, undefined, corsHeaders);
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Internal server error.';
    return jsonResponse({ error: message }, 500, undefined, corsHeaders);
  }
}

export async function onRequest(context: PagesContext): Promise<Response> {
  return handleApiRequest(context.request, context.env);
}
