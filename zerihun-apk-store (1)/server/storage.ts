import crypto from 'node:crypto';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import zlib from 'node:zlib';
import type {
  AppCategory,
  AppRecord,
  DeveloperProfile,
  ReportReason,
  ReportRecord,
  ReviewRecord,
} from '../src/types/app.ts';
import type { AdminAuthStore } from './auth.ts';

function resolveDataRoot(): string {
  const localRoot = path.resolve(process.cwd(), 'data_store');
  if (process.env.VERCEL === '1') {
    return path.resolve(os.tmpdir(), 'zerihun_data_store');
  }
  try {
    fs.accessSync(process.cwd(), fs.constants.W_OK);
    return localRoot;
  } catch {
    return path.resolve(os.tmpdir(), 'zerihun_data_store');
  }
}

const DATA_ROOT = resolveDataRoot();
const APKS_DIR = path.resolve(DATA_ROOT, 'apks');
const ICONS_DIR = path.resolve(DATA_ROOT, 'icons');
const SCREENSHOTS_DIR = path.resolve(DATA_ROOT, 'screenshots');
const DB_FILE = path.resolve(DATA_ROOT, 'metadata.json');

interface StoreSchema {
  adminPasswordHash: string | null;
  apps: AppRecord[];
  reviews: ReviewRecord[];
  reports: ReportRecord[];
  dailyDownloads: Record<string, number>;
}

export function slugify(input: string): string {
  return (
    input
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 64) || 'app-release'
  );
}

export function resolveConfinedPath(baseDir: string, fileKey: string): string {
  const safeName = path.basename(fileKey);
  if (!safeName || safeName !== fileKey || safeName === '.' || safeName === '..') {
    throw new Error('Invalid file key.');
  }
  const resolved = path.resolve(baseDir, safeName);
  if (!resolved.startsWith(baseDir + path.sep)) {
    throw new Error('Path traversal blocked.');
  }
  return resolved;
}

export function isValidApkBuffer(buf: Buffer): boolean {
  if (buf.length < 4) return false;
  return buf[0] === 0x50 && buf[1] === 0x4b && buf[2] === 0x03 && buf[3] === 0x04;
}

export function detectImageMime(buf: Buffer): { mime: string; ext: string } | null {
  if (buf.length < 12) return null;
  if (
    buf[0] === 0x89 &&
    buf[1] === 0x50 &&
    buf[2] === 0x4e &&
    buf[3] === 0x47 &&
    buf[4] === 0x0d &&
    buf[5] === 0x0a &&
    buf[6] === 0x1a &&
    buf[7] === 0x0a
  ) {
    return { mime: 'image/png', ext: '.png' };
  }
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) {
    return { mime: 'image/jpeg', ext: '.jpg' };
  }
  if (
    buf.subarray(0, 4).toString('ascii') === 'RIFF' &&
    buf.subarray(8, 12).toString('ascii') === 'WEBP'
  ) {
    return { mime: 'image/webp', ext: '.webp' };
  }
  return null;
}

function pngChunk(type: string, data: Buffer): Buffer {
  const len = Buffer.alloc(4);
  len.writeUInt32BE(data.length, 0);
  const typeBuf = Buffer.from(type, 'ascii');
  const crcBuf = Buffer.alloc(4);
  crcBuf.writeUInt32BE(zlib.crc32(Buffer.concat([typeBuf, data])) >>> 0, 0);
  return Buffer.concat([len, typeBuf, data, crcBuf]);
}

// Renders clean dark-forest & luxury-gold UI preview PNGs for initial catalog apps
function generateShowcaseScreenshotPng(variant: number, accentShift: number): Buffer {
  const width = 480;
  const height = 270;
  const raw = Buffer.alloc(height * (width * 4 + 1));

  for (let y = 0; y < height; y++) {
    const row = y * (width * 4 + 1);
    raw[row] = 0;
    const ny = y / height;
    for (let x = 0; x < width; x++) {
      const nx = x / width;
      let r = 8 + Math.round(ny * 6);
      let g = 22 + Math.round((1 - nx) * 10 + accentShift * 3);
      let b = 15 + Math.round(ny * 6);

      // Device frame silhouette
      const inCard = nx > 0.08 && nx < 0.92 && ny > 0.1 && ny < 0.9;
      if (inCard) {
        r = 14;
        g = 36;
        b = 25;
        const border = nx < 0.084 || nx > 0.916 || ny < 0.106 || ny > 0.894;
        if (border) {
          r = 158;
          g = 130;
          b = 46;
        }
      }

      // Header gold bar
      if (nx > 0.12 && nx < 0.45 && ny > 0.18 && ny < 0.23) {
        r = 212;
        g = 175;
        b = 55;
      }

      // Dashboard / Screen data blocks
      if (variant === 0) {
        if (nx > 0.12 && nx < 0.88 && ny > 0.3 && ny < 0.52) {
          r = 20;
          g = 48;
          b = 34;
          const barX = (nx - 0.15) / 0.7;
          if (barX > 0 && barX < 0.85 && ny > 0.36 && ny < 0.46) {
            const wave = 0.5 + 0.35 * Math.sin(barX * 12 + accentShift);
            if (ny > 0.46 - wave * 0.09) {
              r = 212;
              g = 175;
              b = 55;
            }
          }
        }
        if (nx > 0.12 && nx < 0.48 && ny > 0.58 && ny < 0.82) {
          r = 18;
          g = 44;
          b = 31;
        }
        if (nx > 0.52 && nx < 0.88 && ny > 0.58 && ny < 0.82) {
          r = 18;
          g = 44;
          b = 31;
        }
      } else {
        for (let rowIdx = 0; rowIdx < 3; rowIdx++) {
          const top = 0.3 + rowIdx * 0.19;
          const bot = top + 0.14;
          if (nx > 0.12 && nx < 0.88 && ny > top && ny < bot) {
            r = 20;
            g = 48;
            b = 34;
            if (nx > 0.15 && nx < 0.22 && ny > top + 0.03 && ny < bot - 0.03) {
              r = 212;
              g = 175;
              b = 55;
            }
          }
        }
      }

      const idx = row + 1 + x * 4;
      raw[idx] = r;
      raw[idx + 1] = g;
      raw[idx + 2] = b;
      raw[idx + 3] = 255;
    }
  }

  const ihdr = Buffer.alloc(13);
  ihdr.writeUInt32BE(width, 0);
  ihdr.writeUInt32BE(height, 4);
  ihdr[8] = 8;
  ihdr[9] = 6;
  const idat = zlib.deflateSync(raw);
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    pngChunk('IHDR', ihdr),
    pngChunk('IDAT', idat),
    pngChunk('IEND', Buffer.alloc(0)),
  ]);
}

function buildValidZipArchive(entries: Array<{ name: string; content: Buffer }>): Buffer {
  const localParts: Buffer[] = [];
  const centralParts: Buffer[] = [];
  let offset = 0;

  for (const entry of entries) {
    const nameBuf = Buffer.from(entry.name, 'utf8');
    const data = entry.content;
    const crc = zlib.crc32(data) >>> 0;

    const localHeader = Buffer.alloc(30);
    localHeader.writeUInt32LE(0x04034b50, 0);
    localHeader.writeUInt16LE(20, 4);
    localHeader.writeUInt16LE(0, 6);
    localHeader.writeUInt16LE(0, 8);
    localHeader.writeUInt16LE(0, 10);
    localHeader.writeUInt16LE(0x5421, 12);
    localHeader.writeUInt32LE(crc, 14);
    localHeader.writeUInt32LE(data.length, 18);
    localHeader.writeUInt32LE(data.length, 22);
    localHeader.writeUInt16LE(nameBuf.length, 26);
    localHeader.writeUInt16LE(0, 28);

    localParts.push(localHeader, nameBuf, data);

    const centralHeader = Buffer.alloc(46);
    centralHeader.writeUInt32LE(0x02014b50, 0);
    centralHeader.writeUInt16LE(20, 4);
    centralHeader.writeUInt16LE(20, 6);
    centralHeader.writeUInt16LE(0, 8);
    centralHeader.writeUInt16LE(0, 10);
    centralHeader.writeUInt16LE(0, 12);
    centralHeader.writeUInt16LE(0x5421, 14);
    centralHeader.writeUInt32LE(crc, 16);
    centralHeader.writeUInt32LE(data.length, 20);
    centralHeader.writeUInt32LE(data.length, 24);
    centralHeader.writeUInt16LE(nameBuf.length, 28);
    centralHeader.writeUInt16LE(0, 30);
    centralHeader.writeUInt16LE(0, 32);
    centralHeader.writeUInt16LE(0, 34);
    centralHeader.writeUInt16LE(0, 36);
    centralHeader.writeUInt32LE(0, 38);
    centralHeader.writeUInt32LE(offset, 42);

    centralParts.push(centralHeader, nameBuf);
    offset += localHeader.length + nameBuf.length + data.length;
  }

  const centralDir = Buffer.concat(centralParts);
  const eocd = Buffer.alloc(22);
  eocd.writeUInt32LE(0x06054b50, 0);
  eocd.writeUInt16LE(0, 4);
  eocd.writeUInt16LE(0, 6);
  eocd.writeUInt16LE(entries.length, 8);
  eocd.writeUInt16LE(entries.length, 10);
  eocd.writeUInt32LE(centralDir.length, 12);
  eocd.writeUInt32LE(offset, 16);
  eocd.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, centralDir, eocd]);
}

interface SeedAppTemplate {
  id: string;
  name: string;
  packageName: string;
  version: string;
  category: AppCategory;
  summary: string;
  description: string;
  developer: string;
  minAndroid: string;
  featured: boolean;
  releaseNotes: string;
  iconUrl: string;
  downloads: number;
  createdAt: string;
}

const SEED_APPS: SeedAppTemplate[] = [
  {
    id: 'zerihun-vault',
    name: 'Zerihun Vault',
    packageName: 'com.zerihun.vault',
    version: '3.4.2',
    category: 'Security',
    summary: 'Hardware-backed offline credential & encrypted note vault for Android.',
    description:
      'Zerihun Vault protects sensitive credentials, recovery phrases, and private documents using Argon2id key derivation and AES-256-GCM local encryption. Designed with zero cloud telemetry, biometric unlock support, and instant encrypted backup export.',
    developer: 'Zerihun Security Labs',
    minAndroid: 'Android 10+',
    featured: true,
    releaseNotes:
      'Added passkey import support, improved Android 15 biometric prompt latency, and tightened clipboard auto-clear timing.',
    iconUrl: '/src/assets/images/app_icon_vault_1796733243113.jpg',
    downloads: 18420,
    createdAt: '2026-11-12T09:00:00.000Z',
  },
  {
    id: 'emerald-audio-pro',
    name: 'Emerald Audio Pro',
    packageName: 'com.zerihun.emeraldaudio',
    version: '2.8.0',
    category: 'Media & Audio',
    summary: 'Lossless FLAC & DSD audiophile player with 32-bit parametric EQ.',
    description:
      'Engineered for high-impedance USB-C DACs and wired reference headphones. Emerald Audio Pro delivers bit-perfect playback, 10-band parametric equalization, gapless album transitions, and an uncluttered dark-mode listening library.',
    developer: 'Abyssinia Acoustics',
    minAndroid: 'Android 9.0+',
    featured: true,
    releaseNotes:
      'Introduced USB Audio Class 2.0 direct hardware volume control and DSD256 native DoP streaming.',
    iconUrl: '/src/assets/images/app_icon_media_1796733240398.jpg',
    downloads: 14285,
    createdAt: '2026-11-20T14:30:00.000Z',
  },
  {
    id: 'compass-field-tools',
    name: 'Compass Field Tools',
    packageName: 'com.zerihun.compass',
    version: '1.9.4',
    category: 'Utilities',
    summary: 'Precision surveyor toolkit with barometer, inclinometer, and GPS telemetry.',
    description:
      'Built for field engineers, architects, and backcountry navigators. Combines calibrated magnetometer bearings, barometric altitude trend charts, level calibration, and raw GNSS satellite lock diagnostics with zero ad trackers.',
    developer: 'Meridian Instruments',
    minAndroid: 'Android 8.1+',
    featured: false,
    releaseNotes:
      'Calibrated magnetic declination tables for 2026–2027 and added dark red night-vision instrument mode.',
    iconUrl: '/src/assets/images/app_icon_utility_1796733242650.jpg',
    downloads: 9640,
    createdAt: '2026-11-28T11:15:00.000Z',
  },
  {
    id: 'atlas-meridian-maps',
    name: 'Atlas Meridian Maps',
    packageName: 'com.zerihun.atlas',
    version: '4.1.0',
    category: 'Navigation',
    summary: 'Offline vector topographic maps with turn-by-turn routing and GPX tracks.',
    description:
      'Download entire regional contour and road vector packs for completely offline navigation. Atlas Meridian Maps supports multi-waypoint GPX elevation profiles, shaded relief terrain layers, and battery-saving background tracking.',
    developer: 'Zerihun Cartography',
    minAndroid: 'Android 10+',
    featured: true,
    releaseNotes:
      'New high-contrast contour shading engine and 35% smaller regional offline vector map bundles.',
    iconUrl: '/src/assets/images/app_icon_atlas_1796733241314.jpg',
    downloads: 21510,
    createdAt: '2026-12-01T16:45:00.000Z',
  },
  {
    id: 'aperture-raw-studio',
    name: 'Aperture Raw Studio',
    packageName: 'com.zerihun.aperture',
    version: '2.3.1',
    category: 'Photography',
    summary: 'Manual DNG RAW camera & film-grade color grading suite for Android.',
    description:
      'Take full manual command over shutter speed, ISO, focus peaking, and false-color exposure zebras. Capture uncompressed 12-bit DNG frames and apply calibrated LUT profiles directly on your handset.',
    developer: 'Solstice Optics',
    minAndroid: 'Android 11+',
    featured: false,
    releaseNotes:
      'Added Camera2 API telephoto lens switching and custom 3D LUT .cube file import.',
    iconUrl: '/src/assets/images/app_icon_studio_1796733243310.jpg',
    downloads: 11890,
    createdAt: '2026-12-05T08:20:00.000Z',
  },
];

let writeQueue: Promise<void> = Promise.resolve();

function runSerialized<T>(task: () => Promise<T>): Promise<T> {
  const result = writeQueue.then(task, task);
  writeQueue = result.then(
    () => undefined,
    () => undefined
  );
  return result;
}

async function ensureDirectories(): Promise<void> {
  await fsp.mkdir(APKS_DIR, { recursive: true });
  await fsp.mkdir(ICONS_DIR, { recursive: true });
  await fsp.mkdir(SCREENSHOTS_DIR, { recursive: true });
}

function getTodayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

async function normalizeExistingRecord(app: AppRecord, index: number): Promise<{ record: AppRecord; changed: boolean }> {
  let changed = false;
  const next: AppRecord = { ...app };
  if (!next.developerSlug) {
    next.developerSlug = slugify(next.developer || 'zerihun');
    changed = true;
  }
  if (!Array.isArray(next.versionHistory) || next.versionHistory.length === 0) {
    next.versionHistory = [
      {
        version: next.version,
        releaseNotes: next.releaseNotes,
        fileSize: next.fileSize,
        updatedAt: next.updatedAt,
      },
    ];
    changed = true;
  }
  if (typeof next.ratingAverage !== 'number') {
    next.ratingAverage = 0;
    changed = true;
  }
  if (typeof next.ratingCount !== 'number') {
    next.ratingCount = 0;
    changed = true;
  }
  if (!Array.isArray(next.screenshots) || next.screenshots.length === 0) {
    const keys: string[] = [];
    const urls: string[] = [];
    for (let s = 0; s < 2; s++) {
      const key = `${next.id}-preview-${s + 1}.png`;
      const target = resolveConfinedPath(SCREENSHOTS_DIR, key);
      if (!fs.existsSync(target)) {
        await fsp.writeFile(target, generateShowcaseScreenshotPng(s, index + 1));
      }
      keys.push(key);
      urls.push(`/api/apps/${next.id}/screenshots/${key}`);
    }
    next.screenshotKeys = keys;
    next.screenshots = urls;
    changed = true;
  }
  return { record: next, changed };
}

async function readStoreUnlocked(): Promise<StoreSchema> {
  await ensureDirectories();
  if (!fs.existsSync(DB_FILE)) {
    const seededApps: AppRecord[] = [];
    const seededReviews: ReviewRecord[] = [];

    for (let i = 0; i < SEED_APPS.length; i++) {
      const tpl = SEED_APPS[i];
      const apkKey = `${tpl.id}-v${tpl.version}.apk`;
      const apkPath = resolveConfinedPath(APKS_DIR, apkKey);
      const manifestXml = Buffer.from(
        `<?xml version="1.0" encoding="utf-8"?>\n<manifest package="${tpl.packageName}" android:versionName="${tpl.version}">\n  <application android:label="${tpl.name}" />\n</manifest>\n`,
        'utf8'
      );
      const metaManifest = Buffer.from(
        `Manifest-Version: 1.0\r\nCreated-By: ZERIHUN APK STORE\r\nPackage: ${tpl.packageName}\r\nVersion: ${tpl.version}\r\n\r\n`,
        'utf8'
      );
      const readmeInfo = Buffer.from(
        `${tpl.name} v${tpl.version}\nDeveloper: ${tpl.developer}\nPackage: ${tpl.packageName}\n\n${tpl.summary}\n`,
        'utf8'
      );
      const archive = buildValidZipArchive([
        { name: 'AndroidManifest.xml', content: manifestXml },
        { name: 'META-INF/MANIFEST.MF', content: metaManifest },
        { name: 'assets/release-info.txt', content: readmeInfo },
      ]);
      await fsp.writeFile(apkPath, archive);
      const sha256 = crypto.createHash('sha256').update(archive).digest('hex');

      const screenshotKeys: string[] = [];
      const screenshots: string[] = [];
      for (let s = 0; s < 2; s++) {
        const sKey = `${tpl.id}-preview-${s + 1}.png`;
        await fsp.writeFile(
          resolveConfinedPath(SCREENSHOTS_DIR, sKey),
          generateShowcaseScreenshotPng(s, i + 1)
        );
        screenshotKeys.push(sKey);
        screenshots.push(`/api/apps/${tpl.id}/screenshots/${sKey}`);
      }

      const initialRating = 4.8 - (i % 3) * 0.2;
      seededReviews.push({
        id: `rev-${tpl.id}-1`,
        appId: tpl.id,
        authorName: i % 2 === 0 ? 'Abebe Bekele' : 'Chaltu Gemechu',
        rating: 5,
        title: 'Clean release and instant verification',
        comment: `${tpl.name} installs cleanly and the SHA-256 digest matches without issues.`,
        createdAt: tpl.createdAt,
      });

      seededApps.push({
        id: tpl.id,
        slug: slugify(tpl.name),
        name: tpl.name,
        packageName: tpl.packageName,
        version: tpl.version,
        category: tpl.category,
        summary: tpl.summary,
        description: tpl.description,
        developer: tpl.developer,
        developerSlug: slugify(tpl.developer),
        minAndroid: tpl.minAndroid,
        featured: tpl.featured,
        releaseNotes: tpl.releaseNotes,
        fileName: `${slugify(tpl.name)}-v${tpl.version}.apk`,
        fileSize: archive.length,
        sha256,
        apkKey,
        iconUrl: tpl.iconUrl,
        screenshots,
        screenshotKeys,
        ratingAverage: Number(initialRating.toFixed(1)),
        ratingCount: 1,
        versionHistory: [
          {
            version: tpl.version,
            releaseNotes: tpl.releaseNotes,
            fileSize: archive.length,
            updatedAt: tpl.createdAt,
          },
        ],
        downloads: tpl.downloads,
        createdAt: tpl.createdAt,
        updatedAt: tpl.createdAt,
      });
    }

    const dailyDownloads: Record<string, number> = {};
    for (let d = 13; d >= 0; d--) {
      const dt = new Date(Date.now() - d * 86400000).toISOString().slice(0, 10);
      dailyDownloads[dt] = 180 + ((13 - d) * 37) % 140;
    }

    const initial: StoreSchema = {
      adminPasswordHash: null,
      apps: seededApps,
      reviews: seededReviews,
      reports: [],
      dailyDownloads,
    };
    await writeStoreUnlocked(initial);
    return initial;
  }

  const raw = await fsp.readFile(DB_FILE, 'utf8');
  const parsed = JSON.parse(raw) as Partial<StoreSchema>;
  const rawApps = Array.isArray(parsed.apps) ? parsed.apps : [];
  let migrated = false;
  const normalizedApps: AppRecord[] = [];
  for (let i = 0; i < rawApps.length; i++) {
    const res = await normalizeExistingRecord(rawApps[i], i);
    normalizedApps.push(res.record);
    if (res.changed) migrated = true;
  }

  const store: StoreSchema = {
    adminPasswordHash: parsed.adminPasswordHash ?? null,
    apps: normalizedApps,
    reviews: Array.isArray(parsed.reviews) ? parsed.reviews : [],
    reports: Array.isArray(parsed.reports) ? parsed.reports : [],
    dailyDownloads:
      parsed.dailyDownloads && typeof parsed.dailyDownloads === 'object' ? parsed.dailyDownloads : {},
  };

  if (migrated || !parsed.reviews || !parsed.reports || !parsed.dailyDownloads) {
    await writeStoreUnlocked(store);
  }
  return store;
}

async function writeStoreUnlocked(data: StoreSchema): Promise<void> {
  await ensureDirectories();
  const tmpFile = `${DB_FILE}.${crypto.randomBytes(6).toString('hex')}.tmp`;
  await fsp.writeFile(tmpFile, JSON.stringify(data, null, 2), 'utf8');
  await fsp.rename(tmpFile, DB_FILE);
}

export const authStore: AdminAuthStore = {
  async getPasswordHash(): Promise<string | null> {
    const store = await runSerialized(() => readStoreUnlocked());
    return store.adminPasswordHash;
  },
  async setPasswordHash(hash: string): Promise<void> {
    await runSerialized(async () => {
      const store = await readStoreUnlocked();
      if (store.adminPasswordHash) {
        throw new Error('Administrator password has already been claimed.');
      }
      store.adminPasswordHash = hash;
      await writeStoreUnlocked(store);
    });
  },
};

export async function listApps(): Promise<AppRecord[]> {
  const store = await runSerialized(() => readStoreUnlocked());
  return [...store.apps];
}

export async function getAppById(id: string): Promise<AppRecord | null> {
  const store = await runSerialized(() => readStoreUnlocked());
  return store.apps.find((a) => a.id === id || a.slug === id) ?? null;
}

export async function saveApkFile(apkKey: string, buffer: Buffer): Promise<void> {
  await ensureDirectories();
  const targetPath = resolveConfinedPath(APKS_DIR, apkKey);
  await fsp.writeFile(targetPath, buffer);
}

export async function readApkFileStream(apkKey: string): Promise<{ stream: fs.ReadStream; size: number }> {
  const targetPath = resolveConfinedPath(APKS_DIR, apkKey);
  const stat = await fsp.stat(targetPath);
  return {
    stream: fs.createReadStream(targetPath),
    size: stat.size,
  };
}

export async function deleteApkFile(apkKey: string): Promise<void> {
  try {
    const targetPath = resolveConfinedPath(APKS_DIR, apkKey);
    if (fs.existsSync(targetPath)) {
      await fsp.unlink(targetPath);
    }
  } catch {
    // Ignore cleanup errors
  }
}

export async function saveIconFile(iconKey: string, buffer: Buffer): Promise<void> {
  await ensureDirectories();
  const targetPath = resolveConfinedPath(ICONS_DIR, iconKey);
  await fsp.writeFile(targetPath, buffer);
}

export async function readIconFile(iconKey: string): Promise<{ buffer: Buffer; mime: string } | null> {
  try {
    const targetPath = resolveConfinedPath(ICONS_DIR, iconKey);
    if (!fs.existsSync(targetPath)) return null;
    const buffer = await fsp.readFile(targetPath);
    const detected = detectImageMime(buffer);
    return {
      buffer,
      mime: detected?.mime ?? 'application/octet-stream',
    };
  } catch {
    return null;
  }
}

export async function deleteIconFile(iconKey: string | undefined): Promise<void> {
  if (!iconKey) return;
  try {
    const targetPath = resolveConfinedPath(ICONS_DIR, iconKey);
    if (fs.existsSync(targetPath)) {
      await fsp.unlink(targetPath);
    }
  } catch {
    // Ignore cleanup errors
  }
}

export async function saveScreenshotFile(key: string, buffer: Buffer): Promise<void> {
  await ensureDirectories();
  const targetPath = resolveConfinedPath(SCREENSHOTS_DIR, key);
  await fsp.writeFile(targetPath, buffer);
}

export async function readScreenshotFile(key: string): Promise<{ buffer: Buffer; mime: string } | null> {
  try {
    const targetPath = resolveConfinedPath(SCREENSHOTS_DIR, key);
    if (!fs.existsSync(targetPath)) return null;
    const buffer = await fsp.readFile(targetPath);
    const detected = detectImageMime(buffer);
    return {
      buffer,
      mime: detected?.mime ?? 'image/png',
    };
  } catch {
    return null;
  }
}

export async function deleteScreenshotFiles(keys: string[] | undefined): Promise<void> {
  if (!keys || keys.length === 0) return;
  for (const key of keys) {
    try {
      const targetPath = resolveConfinedPath(SCREENSHOTS_DIR, key);
      if (fs.existsSync(targetPath)) {
        await fsp.unlink(targetPath);
      }
    } catch {
      // Ignore cleanup errors
    }
  }
}

export async function createAppRecord(record: AppRecord): Promise<AppRecord> {
  return runSerialized(async () => {
    const store = await readStoreUnlocked();
    store.apps.unshift(record);
    await writeStoreUnlocked(store);
    return record;
  });
}

export async function updateAppRecord(
  id: string,
  updater: (existing: AppRecord) => AppRecord
): Promise<AppRecord | null> {
  return runSerialized(async () => {
    const store = await readStoreUnlocked();
    const index = store.apps.findIndex((a) => a.id === id);
    if (index === -1) return null;
    const updated = updater(store.apps[index]);
    store.apps[index] = updated;
    await writeStoreUnlocked(store);
    return updated;
  });
}

export async function incrementAppDownloads(id: string): Promise<AppRecord | null> {
  return runSerialized(async () => {
    const store = await readStoreUnlocked();
    const index = store.apps.findIndex((a) => a.id === id || a.slug === id);
    if (index === -1) return null;
    store.apps[index] = {
      ...store.apps[index],
      downloads: store.apps[index].downloads + 1,
    };
    const today = getTodayKey();
    store.dailyDownloads[today] = (store.dailyDownloads[today] ?? 0) + 1;
    await writeStoreUnlocked(store);
    return store.apps[index];
  });
}

export async function deleteAppRecord(id: string): Promise<AppRecord | null> {
  return runSerialized(async () => {
    const store = await readStoreUnlocked();
    const index = store.apps.findIndex((a) => a.id === id);
    if (index === -1) return null;
    const [removed] = store.apps.splice(index, 1);
    store.reviews = store.reviews.filter((r) => r.appId !== removed.id);
    store.reports = store.reports.filter((rep) => rep.appId !== removed.id);
    await writeStoreUnlocked(store);
    return removed;
  });
}

// --- Reviews ---

export async function listAppReviews(appId: string): Promise<ReviewRecord[]> {
  const store = await runSerialized(() => readStoreUnlocked());
  return store.reviews
    .filter((r) => r.appId === appId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export async function addAppReview(input: {
  appId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
}): Promise<{ review: ReviewRecord; app: AppRecord } | null> {
  return runSerialized(async () => {
    const store = await readStoreUnlocked();
    const appIdx = store.apps.findIndex((a) => a.id === input.appId || a.slug === input.appId);
    if (appIdx === -1) return null;

    const realAppId = store.apps[appIdx].id;
    const review: ReviewRecord = {
      id: `rev-${crypto.randomBytes(5).toString('hex')}`,
      appId: realAppId,
      authorName: input.authorName,
      rating: input.rating,
      title: input.title,
      comment: input.comment,
      createdAt: new Date().toISOString(),
    };
    store.reviews.unshift(review);

    const appReviews = store.reviews.filter((r) => r.appId === realAppId);
    const sum = appReviews.reduce((acc, r) => acc + r.rating, 0);
    const avg = appReviews.length > 0 ? Number((sum / appReviews.length).toFixed(1)) : 0;

    store.apps[appIdx] = {
      ...store.apps[appIdx],
      ratingAverage: avg,
      ratingCount: appReviews.length,
    };

    await writeStoreUnlocked(store);
    return { review, app: store.apps[appIdx] };
  });
}

export async function deleteAppReview(appId: string, reviewId: string): Promise<boolean> {
  return runSerialized(async () => {
    const store = await readStoreUnlocked();
    const before = store.reviews.length;
    store.reviews = store.reviews.filter((r) => !(r.appId === appId && r.id === reviewId));
    if (store.reviews.length === before) return false;

    const appIdx = store.apps.findIndex((a) => a.id === appId);
    if (appIdx !== -1) {
      const appReviews = store.reviews.filter((r) => r.appId === appId);
      const sum = appReviews.reduce((acc, r) => acc + r.rating, 0);
      store.apps[appIdx] = {
        ...store.apps[appIdx],
        ratingAverage: appReviews.length > 0 ? Number((sum / appReviews.length).toFixed(1)) : 0,
        ratingCount: appReviews.length,
      };
    }

    await writeStoreUnlocked(store);
    return true;
  });
}

// --- Reports ---

export async function addAppReport(input: {
  appId: string;
  reason: ReportReason;
  details: string;
  reporterEmail?: string;
}): Promise<ReportRecord | null> {
  return runSerialized(async () => {
    const store = await readStoreUnlocked();
    const app = store.apps.find((a) => a.id === input.appId || a.slug === input.appId);
    if (!app) return null;

    const report: ReportRecord = {
      id: `rep-${crypto.randomBytes(5).toString('hex')}`,
      appId: app.id,
      appName: app.name,
      reason: input.reason,
      details: input.details,
      reporterEmail: input.reporterEmail || undefined,
      status: 'open',
      createdAt: new Date().toISOString(),
    };
    store.reports.unshift(report);
    await writeStoreUnlocked(store);
    return report;
  });
}

export async function listReports(): Promise<ReportRecord[]> {
  const store = await runSerialized(() => readStoreUnlocked());
  return [...store.reports].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function updateReportStatus(
  reportId: string,
  status: 'open' | 'resolved' | 'dismissed'
): Promise<ReportRecord | null> {
  return runSerialized(async () => {
    const store = await readStoreUnlocked();
    const idx = store.reports.findIndex((r) => r.id === reportId);
    if (idx === -1) return null;
    store.reports[idx] = { ...store.reports[idx], status };
    await writeStoreUnlocked(store);
    return store.reports[idx];
  });
}

// --- Developers & Analytics ---

export async function listDeveloperProfiles(): Promise<DeveloperProfile[]> {
  const store = await runSerialized(() => readStoreUnlocked());
  const bySlug = new Map<string, AppRecord[]>();
  for (const app of store.apps) {
    const key = app.developerSlug || slugify(app.developer);
    const list = bySlug.get(key) ?? [];
    list.push(app);
    bySlug.set(key, list);
  }

  const profiles: DeveloperProfile[] = [];
  for (const [slug, devApps] of bySlug.entries()) {
    const totalDownloads = devApps.reduce((s, a) => s + a.downloads, 0);
    const rated = devApps.filter((a) => a.ratingCount > 0);
    const avgRating =
      rated.length > 0
        ? Number((rated.reduce((s, a) => s + a.ratingAverage, 0) / rated.length).toFixed(1))
        : 0;
    const categories = Array.from(new Set(devApps.map((a) => a.category)));
    profiles.push({
      developer: devApps[0].developer,
      developerSlug: slug,
      appCount: devApps.length,
      totalDownloads,
      averageRating: avgRating,
      categories,
      apps: devApps.sort((a, b) => b.downloads - a.downloads),
    });
  }

  return profiles.sort((a, b) => b.totalDownloads - a.totalDownloads);
}

export async function getStoreAnalyticsSnapshot() {
  const store = await runSerialized(() => readStoreUnlocked());
  const dailyDownloads: Array<{ date: string; downloads: number }> = [];
  for (let d = 13; d >= 0; d--) {
    const dateKey = new Date(Date.now() - d * 86400000).toISOString().slice(0, 10);
    dailyDownloads.push({
      date: dateKey,
      downloads: store.dailyDownloads[dateKey] ?? 0,
    });
  }
  return {
    apps: [...store.apps],
    reviews: [...store.reviews],
    reports: [...store.reports],
    dailyDownloads,
  };
}
