export type AppCategory =
  | 'Productivity'
  | 'Security'
  | 'Media & Audio'
  | 'Utilities'
  | 'Navigation'
  | 'Photography'
  | 'Finance'
  | 'Developer Tools';

export const APP_CATEGORIES: AppCategory[] = [
  'Productivity',
  'Security',
  'Media & Audio',
  'Utilities',
  'Navigation',
  'Photography',
  'Finance',
  'Developer Tools',
];

export type ReportReason =
  | 'Broken APK'
  | 'Security Concern'
  | 'Copyright / DMCA'
  | 'Incorrect Metadata'
  | 'Other';

export const REPORT_REASONS: ReportReason[] = [
  'Broken APK',
  'Security Concern',
  'Copyright / DMCA',
  'Incorrect Metadata',
  'Other',
];

export interface VersionHistoryEntry {
  version: string;
  releaseNotes: string;
  fileSize: number;
  updatedAt: string;
}

export interface AppRecord {
  id: string;
  slug: string;
  name: string;
  packageName: string;
  version: string;
  category: AppCategory;
  summary: string;
  description: string;
  developer: string;
  developerSlug: string;
  minAndroid: string;
  featured: boolean;
  releaseNotes: string;
  fileName: string;
  fileSize: number;
  sha256: string;
  apkKey: string;
  iconUrl: string;
  iconKey?: string;
  screenshots: string[];
  screenshotKeys?: string[];
  ratingAverage: number;
  ratingCount: number;
  versionHistory: VersionHistoryEntry[];
  downloads: number;
  createdAt: string;
  updatedAt: string;
}

export interface ReviewRecord {
  id: string;
  appId: string;
  authorName: string;
  rating: number;
  title: string;
  comment: string;
  createdAt: string;
}

export interface ReportRecord {
  id: string;
  appId: string;
  appName: string;
  reason: ReportReason;
  details: string;
  reporterEmail?: string;
  status: 'open' | 'resolved' | 'dismissed';
  createdAt: string;
}

export interface DeveloperProfile {
  developer: string;
  developerSlug: string;
  appCount: number;
  totalDownloads: number;
  averageRating: number;
  categories: AppCategory[];
  apps: AppRecord[];
}

export interface AdminSessionStatus {
  authenticated: boolean;
  setupRequired: boolean;
  authSource: 'env' | 'claimed' | 'unclaimed';
}

export interface AdminStatsResponse {
  totalApps: number;
  totalDownloads: number;
  totalStorageBytes: number;
  featuredCount: number;
  totalReviews: number;
  openReportsCount: number;
  averageStoreRating: number;
  categories: Record<string, { count: number; downloads: number }>;
  dailyDownloads: Array<{ date: string; downloads: number }>;
  topApps: AppRecord[];
  recentApps: AppRecord[];
  reports: ReportRecord[];
}
