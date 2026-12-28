import {DEFAULT_CHANNEL_LISTS} from '../data/mockCatalog';
import type {
  ChannelLists,
  HistoryEntry,
  HomeFeedCache,
  PlayerPreferences,
  Track,
} from '../types/music';

const KEYS = {
  queue: 'sonictube.queue.v1',
  currentTrackId: 'sonictube.currentTrackId.v1',
  history: 'sonictube.history.v1',
  favorites: 'sonictube.favorites.v1',
  prefs: 'sonictube.prefs.v1',
  homeCache: 'sonictube.homeCache.v1',
  adminPicksCache: 'sonictube.adminPicksCache.v1',
};

export const HOME_CACHE_TTL_MS = 3 * 60 * 60 * 1000; // 3 hours

export const DEFAULT_PREFS: PlayerPreferences = {
  shuffle: false,
  repeat: 'all',
  volume: 0.72,
  muted: false,
  regionCode: 'BD',
  audioOnlyMode: false,
  keepScreenHintDismissed: false,
  channelLists: DEFAULT_CHANNEL_LISTS,
  adminPicksUrl: '',
};

function safeRead<T>(key: string, fallback: T): T {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function safeWrite<T>(key: string, value: T): void {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Ignore storage quota errors gracefully
  }
}

export function buildHomeCacheKey(regionCode: string, channelLists: ChannelLists): string {
  return JSON.stringify({
    r: regionCode || 'BD',
    c: channelLists,
  });
}

export function loadHomeCache(): HomeFeedCache | null {
  const data = safeRead<HomeFeedCache | null>(KEYS.homeCache, null);
  if (!data || !data.data || !Array.isArray(data.data.trending)) return null;
  return data;
}

export function saveHomeCache(cache: HomeFeedCache): void {
  safeWrite(KEYS.homeCache, cache);
}

export interface AdminPicksCache {
  url: string;
  updatedAt: number;
  tracks: Track[];
}

export function loadAdminPicksCache(): AdminPicksCache | null {
  const data = safeRead<AdminPicksCache | null>(KEYS.adminPicksCache, null);
  if (!data || !Array.isArray(data.tracks)) return null;
  return data;
}

export function saveAdminPicksCache(cache: AdminPicksCache): void {
  safeWrite(KEYS.adminPicksCache, cache);
}

export function loadQueue(): Track[] {
  const data = safeRead<Track[]>(KEYS.queue, []);
  return Array.isArray(data) ? data : [];
}

export function saveQueue(queue: Track[]): void {
  safeWrite(KEYS.queue, queue.slice(0, 120));
}

export function loadCurrentTrackId(): string | null {
  return safeRead<string | null>(KEYS.currentTrackId, null);
}

export function saveCurrentTrackId(id: string | null): void {
  safeWrite(KEYS.currentTrackId, id);
}

export function loadHistory(): HistoryEntry[] {
  const data = safeRead<HistoryEntry[]>(KEYS.history, []);
  return Array.isArray(data) ? data : [];
}

export function saveHistory(history: HistoryEntry[]): void {
  safeWrite(KEYS.history, history.slice(0, 60));
}

export function loadFavorites(): Track[] {
  const data = safeRead<Track[]>(KEYS.favorites, []);
  return Array.isArray(data) ? data : [];
}

export function saveFavorites(favorites: Track[]): void {
  safeWrite(KEYS.favorites, favorites.slice(0, 120));
}

export function loadPreferences(): PlayerPreferences {
  const stored = safeRead<Partial<PlayerPreferences>>(KEYS.prefs, {});
  const mergedLists: ChannelLists = {
    newSongs: stored.channelLists?.newSongs?.length
      ? stored.channelLists.newSongs
      : DEFAULT_CHANNEL_LISTS.newSongs,
    bangla: stored.channelLists?.bangla?.length
      ? stored.channelLists.bangla
      : DEFAULT_CHANNEL_LISTS.bangla,
    hindi: stored.channelLists?.hindi?.length
      ? stored.channelLists.hindi
      : DEFAULT_CHANNEL_LISTS.hindi,
    english: stored.channelLists?.english?.length
      ? stored.channelLists.english
      : DEFAULT_CHANNEL_LISTS.english,
  };
  return {
    ...DEFAULT_PREFS,
    ...stored,
    regionCode: stored.regionCode || 'BD',
    channelLists: mergedLists,
  };
}

export function savePreferences(prefs: PlayerPreferences): void {
  safeWrite(KEYS.prefs, prefs);
}
