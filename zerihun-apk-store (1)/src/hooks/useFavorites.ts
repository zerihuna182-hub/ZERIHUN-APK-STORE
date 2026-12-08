import { useCallback, useEffect, useState } from 'react';
import type { AppRecord } from '../types/app';

const FAVORITES_KEY = 'zerihun_favorites_v1';
const KNOWN_VERSIONS_KEY = 'zerihun_known_versions_v1';

export function useFavorites() {
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(FAVORITES_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(FAVORITES_KEY, JSON.stringify(favoriteIds));
    } catch {
      // Ignore storage quota errors
    }
  }, [favoriteIds]);

  const toggleFavorite = useCallback((id: string) => {
    setFavoriteIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  }, []);

  const isFavorite = useCallback((id: string) => favoriteIds.includes(id), [favoriteIds]);

  return { favoriteIds, toggleFavorite, isFavorite };
}

export interface UpdateAlert {
  app: AppRecord;
  previousVersion?: string;
  isBookmarked: boolean;
}

export function useUpdateNotifications(apps: AppRecord[], favoriteIds: string[]) {
  const [knownVersions, setKnownVersions] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem(KNOWN_VERSIONS_KEY);
      return raw ? (JSON.parse(raw) as Record<string, string>) : {};
    } catch {
      return {};
    }
  });

  const updates: UpdateAlert[] = apps
    .filter((app) => {
      const seenVersion = knownVersions[app.id];
      const isBookmarked = favoriteIds.includes(app.id);
      if (seenVersion && seenVersion !== app.version) return true;
      if (isBookmarked && !seenVersion) return false;
      const ageDays = (Date.now() - new Date(app.updatedAt).getTime()) / 86400000;
      return ageDays <= 14 && !seenVersion;
    })
    .map((app) => ({
      app,
      previousVersion: knownVersions[app.id],
      isBookmarked: favoriteIds.includes(app.id),
    }));

  const markAllSeen = useCallback(() => {
    const next: Record<string, string> = {};
    for (const app of apps) {
      next[app.id] = app.version;
    }
    setKnownVersions(next);
    try {
      localStorage.setItem(KNOWN_VERSIONS_KEY, JSON.stringify(next));
    } catch {
      // Ignore storage errors
    }
  }, [apps]);

  return { updates, markAllSeen };
}
