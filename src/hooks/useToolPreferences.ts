import { useCallback, useEffect, useState } from 'react';

const FAVORITES_KEY = 'wc-favorite-tools';
const RECENT_KEY = 'wc-recent-tools';
const SYNC_EVENT = 'wc-preferences-updated';

function readIdList(key: string): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string') : [];
  } catch {
    return [];
  }
}

function writeIdList(key: string, list: string[]): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(list));
    window.dispatchEvent(new Event(SYNC_EVENT));
  } catch {}
}

export function useToolPreferences() {
  const [favoriteIds, setFavoriteIds] = useState<string[]>(() => readIdList(FAVORITES_KEY));
  const [recentIds, setRecentIds] = useState<string[]>(() => readIdList(RECENT_KEY));

  useEffect(() => {
    const refresh = () => {
      setFavoriteIds(readIdList(FAVORITES_KEY));
      setRecentIds(readIdList(RECENT_KEY));
    };
    window.addEventListener(SYNC_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(SYNC_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const toggleFavorite = useCallback((toolId: string) => {
    const current = readIdList(FAVORITES_KEY);
    const exists = current.includes(toolId);
    const next = exists ? current.filter((id) => id !== toolId) : [toolId, ...current].slice(0, 48);
    writeIdList(FAVORITES_KEY, next);
    setFavoriteIds(next);
    return !exists;
  }, []);

  const recordRecent = useCallback((toolId: string) => {
    const current = readIdList(RECENT_KEY);
    const next = [toolId, ...current.filter((id) => id !== toolId)].slice(0, 10);
    writeIdList(RECENT_KEY, next);
    setRecentIds(next);
  }, []);

  const isFavorite = useCallback((toolId: string) => favoriteIds.includes(toolId), [favoriteIds]);

  return { favoriteIds, recentIds, toggleFavorite, recordRecent, isFavorite };
}
