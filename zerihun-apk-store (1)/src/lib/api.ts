import type {
  AdminSessionStatus,
  AdminStatsResponse,
  AppRecord,
  DeveloperProfile,
  ReportReason,
  ReportRecord,
  ReviewRecord,
} from '../types/app';

const RAW_API_BASE = (import.meta.env.VITE_API_BASE_URL || '').trim().replace(/\/+$/, '');

export function resolveApiUrl(path: string): string {
  if (!path) return path;
  if (/^https?:\/\//i.test(path)) return path;
  if (path.startsWith('/api/') && RAW_API_BASE) {
    return `${RAW_API_BASE}${path}`;
  }
  return path;
}

async function parseErrorMessage(res: Response, fallback: string): Promise<string> {
  try {
    const text = (await res.text()).trim();
    if (text.startsWith('{')) {
      const data = JSON.parse(text) as { error?: string };
      if (data && typeof data.error === 'string' && data.error.trim()) {
        return data.error;
      }
    }
    if (res.status === 404 || res.status >= 500) {
      return `Backend API returned HTTP ${res.status}. Check your API deployment or VITE_API_BASE_URL configuration.`;
    }
  } catch {
    // Non-JSON response
  }
  return fallback;
}

export async function fetchApps(params?: {
  q?: string;
  category?: string;
  featured?: boolean;
  minRating?: number;
  sort?: 'latest' | 'downloads' | 'rating' | 'name';
}): Promise<AppRecord[]> {
  const search = new URLSearchParams();
  if (params?.q) search.set('q', params.q);
  if (params?.category && params.category !== 'All') search.set('category', params.category);
  if (params?.featured) search.set('featured', 'true');
  if (params?.minRating) search.set('minRating', String(params.minRating));
  if (params?.sort) search.set('sort', params.sort);

  const qs = search.toString();
  const res = await fetch(resolveApiUrl(`/api/apps${qs ? `?${qs}` : ''}`), {
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to load applications.'));
  }
  const data = (await res.json()) as { apps: AppRecord[] };
  return data.apps;
}

export async function fetchAppById(id: string): Promise<AppRecord> {
  const res = await fetch(resolveApiUrl(`/api/apps/${encodeURIComponent(id)}`), {
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Application could not be loaded.'));
  }
  const data = (await res.json()) as { app: AppRecord };
  return data.app;
}

export async function fetchAppReviews(id: string): Promise<{
  reviews: ReviewRecord[];
  averageRating: number;
  totalReviews: number;
}> {
  const res = await fetch(resolveApiUrl(`/api/apps/${encodeURIComponent(id)}/reviews`), {
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Unable to load reviews.'));
  }
  return (await res.json()) as {
    reviews: ReviewRecord[];
    averageRating: number;
    totalReviews: number;
  };
}

export async function submitAppReview(
  id: string,
  payload: { authorName: string; rating: number; title: string; comment: string }
): Promise<{ review: ReviewRecord; app: AppRecord }> {
  const res = await fetch(resolveApiUrl(`/api/apps/${encodeURIComponent(id)}/reviews`), {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to submit review.'));
  }
  return (await res.json()) as { review: ReviewRecord; app: AppRecord };
}

export async function submitAppReport(
  id: string,
  payload: { reason: ReportReason; details: string; reporterEmail?: string }
): Promise<ReportRecord> {
  const res = await fetch(resolveApiUrl(`/api/apps/${encodeURIComponent(id)}/report`), {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to submit application report.'));
  }
  const data = (await res.json()) as { report: ReportRecord };
  return data.report;
}

export async function fetchDevelopers(): Promise<DeveloperProfile[]> {
  const res = await fetch(resolveApiUrl('/api/developers'), {
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Unable to load developer profiles.'));
  }
  const data = (await res.json()) as { developers: DeveloperProfile[] };
  return data.developers;
}

export async function fetchDeveloperBySlug(slug: string): Promise<DeveloperProfile> {
  const res = await fetch(resolveApiUrl(`/api/developers/${encodeURIComponent(slug)}`), {
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Developer profile not found.'));
  }
  const data = (await res.json()) as { developer: DeveloperProfile };
  return data.developer;
}

export async function downloadApkBinary(
  app: AppRecord,
  onProgress?: (percent: number | null) => void
): Promise<void> {
  const res = await fetch(resolveApiUrl(`/api/apps/${encodeURIComponent(app.id)}/download`), {
    method: 'GET',
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'APK download failed. Please try again.'));
  }

  const contentLengthHeader = res.headers.get('content-length');
  const totalBytes = contentLengthHeader ? Number(contentLengthHeader) : app.fileSize;

  let blob: Blob;
  if (res.body && typeof res.body.getReader === 'function') {
    const reader = res.body.getReader();
    const chunks: Uint8Array[] = [];
    let received = 0;

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      if (value) {
        chunks.push(value);
        received += value.length;
        if (onProgress && totalBytes > 0) {
          onProgress(Math.min(100, Math.round((received / totalBytes) * 100)));
        }
      }
    }
    blob = new Blob(chunks as BlobPart[], { type: 'application/vnd.android.package-archive' });
  } else {
    if (onProgress) onProgress(null);
    blob = await res.blob();
  }

  const objectUrl = URL.createObjectURL(blob);
  try {
    const anchor = document.createElement('a');
    anchor.href = objectUrl;
    anchor.download = app.fileName || `${app.slug}-v${app.version}.apk`;
    anchor.style.display = 'none';
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(objectUrl), 1500);
  }
}

export async function fetchAdminSession(): Promise<AdminSessionStatus> {
  const res = await fetch(resolveApiUrl('/api/admin/session'), {
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Unable to verify administrator session.'));
  }
  return (await res.json()) as AdminSessionStatus;
}

export async function bootstrapAdminPassword(password: string): Promise<void> {
  const res = await fetch(resolveApiUrl('/api/admin/bootstrap'), {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify({ password }),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to initialize administrator password.'));
  }
}

export async function loginAdmin(password: string): Promise<void> {
  const res = await fetch(resolveApiUrl('/api/admin/login'), {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify({ password }),
  });
  if (!res.ok) {
    const fallback =
      res.status === 401
        ? 'Invalid administrator password.'
        : `Authentication service unavailable (HTTP ${res.status}).`;
    throw new Error(await parseErrorMessage(res, fallback));
  }
}

export async function logoutAdmin(): Promise<void> {
  const res = await fetch(resolveApiUrl('/api/admin/logout'), {
    method: 'POST',
    credentials: 'include',
    headers: {
      'X-Requested-With': 'XMLHttpRequest',
    },
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to sign out.'));
  }
}

export async function fetchAdminStats(): Promise<AdminStatsResponse> {
  const res = await fetch(resolveApiUrl('/api/admin/stats'), {
    credentials: 'include',
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Unable to load store statistics.'));
  }
  return (await res.json()) as AdminStatsResponse;
}

export async function updateAdminReportStatus(
  reportId: string,
  status: 'open' | 'resolved' | 'dismissed'
): Promise<ReportRecord> {
  const res = await fetch(resolveApiUrl(`/api/admin/reports/${encodeURIComponent(reportId)}`), {
    method: 'PATCH',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      'X-Requested-With': 'XMLHttpRequest',
    },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to update report status.'));
  }
  const data = (await res.json()) as { report: ReportRecord };
  return data.report;
}

export function uploadAdminAppWithProgress(
  method: 'POST' | 'PUT',
  url: string,
  formData: FormData,
  onProgress: (percent: number) => void
): Promise<AppRecord> {
  return new Promise((resolve, reject) => {
    const xhr = new XMLHttpRequest();
    xhr.open(method, resolveApiUrl(url), true);
    xhr.withCredentials = true;
    xhr.setRequestHeader('X-Requested-With', 'XMLHttpRequest');

    xhr.upload.addEventListener('progress', (event) => {
      if (event.lengthComputable && event.total > 0) {
        onProgress(Math.min(100, Math.round((event.loaded / event.total) * 100)));
      }
    });

    xhr.addEventListener('load', () => {
      try {
        const parsed = JSON.parse(xhr.responseText) as { app?: AppRecord; error?: string };
        if (xhr.status >= 200 && xhr.status < 300 && parsed.app) {
          resolve(parsed.app);
        } else {
          reject(new Error(parsed.error || `Upload failed with status ${xhr.status}.`));
        }
      } catch {
        reject(new Error(`Upload failed with status ${xhr.status}.`));
      }
    });

    xhr.addEventListener('error', () => {
      reject(new Error('Network error occurred while uploading package.'));
    });

    xhr.addEventListener('abort', () => {
      reject(new Error('Upload was cancelled.'));
    });

    xhr.send(formData);
  });
}

export async function deleteAdminApp(id: string): Promise<void> {
  const res = await fetch(resolveApiUrl(`/api/admin/apps/${encodeURIComponent(id)}`), {
    method: 'DELETE',
    credentials: 'include',
    headers: {
      'X-Requested-With': 'XMLHttpRequest',
    },
  });
  if (!res.ok) {
    throw new Error(await parseErrorMessage(res, 'Failed to delete application.'));
  }
}
