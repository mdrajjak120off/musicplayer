import {buildMockHomeFeed, filterMockCatalog, GENRE_CHIPS} from '../data/mockCatalog';
import type {
  ChannelLists,
  GenreKey,
  HomeFeedData,
  Track,
  YouTubeFetchResult,
} from '../types/music';

const YT_API_BASE = 'https://www.googleapis.com/youtube/v3';

// Non-music keywords filtered out of results to enforce a music-only feed
const NON_MUSIC_BLOCKLIST =
  /\b(vlog|daily vlog|gameplay|walkthrough|let'?s play|gaming|news|breaking news|podcast|prank|comedy sketch|unboxing|product review|tutorial|how to|makeup|mukbang|reaction video|reacts to|highlights|interview|q&a|stream clip|minecraft|fortnite|valorant|pubg|fifa|gta|natok|drama episode|full drama|telefilm)\b/i;

// Strictly build-time environment variable only — never read from UI or localStorage.
function getBuildTimeApiKey(): string {
  const envKey = (import.meta.env.VITE_YOUTUBE_API_KEY as string | undefined) ?? '';
  const trimmed = envKey.trim();
  if (!trimmed || trimmed === 'your_youtube_data_api_v3_key_here') {
    return '';
  }
  return trimmed;
}

export function parseIsoDuration(iso: string): number {
  const match = /^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/.exec(iso || '');
  if (!match) return 0;
  const hours = Number(match[1] ?? 0);
  const minutes = Number(match[2] ?? 0);
  const seconds = Number(match[3] ?? 0);
  return hours * 3600 + minutes * 60 + seconds;
}

export function formatDuration(totalSeconds: number): string {
  if (!Number.isFinite(totalSeconds) || totalSeconds <= 0) return '0:00';
  const secs = Math.floor(totalSeconds);
  const h = Math.floor(secs / 3600);
  const m = Math.floor((secs % 3600) / 60);
  const s = secs % 60;
  if (h > 0) {
    return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
  }
  return `${m}:${String(s).padStart(2, '0')}`;
}

export function formatCompactViews(rawCount?: string): string {
  const n = Number(rawCount ?? 0);
  if (!Number.isFinite(n) || n <= 0) return 'Music track';
  if (n >= 1_000_000_000) return `${(n / 1_000_000_000).toFixed(1)}B plays`;
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M plays`;
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K plays`;
  return `${n} plays`;
}

export function formatRelativeDate(isoDate?: string): string {
  if (!isoDate) return 'Recent';
  const diffMs = Date.now() - new Date(isoDate).getTime();
  if (Number.isNaN(diffMs) || diffMs < 0) return 'Recent';
  const days = Math.floor(diffMs / 86_400_000);
  if (days < 1) return 'Today';
  if (days < 7) return `${days}d ago`;
  if (days < 30) return `${Math.floor(days / 7)}w ago`;
  if (days < 365) return `${Math.floor(days / 30)}mo ago`;
  return `${Math.floor(days / 365)}y ago`;
}

function splitArtistAndTitle(rawTitle: string, channelTitle: string): {title: string; artist: string} {
  const cleaned = rawTitle
    .replace(/\s*\(official\s*(music\s*)?video\)\s*/gi, ' ')
    .replace(/\s*\[official\s*(music\s*)?video\]\s*/gi, ' ')
    .replace(/\s*\(official\s*audio\)\s*/gi, ' ')
    .replace(/\s*\(lyric\s*video\)\s*/gi, ' ')
    .replace(/\s*\|.*$/, '')
    .trim();

  const dashMatch = /^(.+?)\s+[-–—]\s+(.+)$/.exec(cleaned);
  if (dashMatch && dashMatch[1].length <= 42) {
    return {
      artist: dashMatch[1].trim(),
      title: dashMatch[2].trim(),
    };
  }
  return {
    title: cleaned || rawTitle,
    artist: channelTitle.replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '').trim() || 'Unknown Artist',
  };
}

interface RawYtVideoItem {
  id: string | {videoId?: string};
  snippet?: {
    title?: string;
    channelTitle?: string;
    publishedAt?: string;
    categoryId?: string;
    resourceId?: {videoId?: string};
    thumbnails?: {
      high?: {url?: string};
      medium?: {url?: string};
      maxres?: {url?: string};
    };
  };
  contentDetails?: {duration?: string; videoId?: string};
  statistics?: {viewCount?: string};
}

function mapVideoItem(item: RawYtVideoItem, genre: GenreKey): Track | null {
  const videoId =
    typeof item.id === 'string'
      ? item.id
      : item.id?.videoId ?? item.contentDetails?.videoId ?? item.snippet?.resourceId?.videoId;
  if (!videoId || !item.snippet?.title) return null;

  const rawTitle = item.snippet.title;
  if (rawTitle === 'Private video' || rawTitle === 'Deleted video') return null;

  const channelTitle = item.snippet.channelTitle ?? 'Music Channel';
  if (NON_MUSIC_BLOCKLIST.test(rawTitle) || NON_MUSIC_BLOCKLIST.test(channelTitle)) {
    return null;
  }

  const durationSeconds = parseIsoDuration(item.contentDetails?.duration ?? '');
  if (durationSeconds > 0 && durationSeconds < 45) {
    return null;
  }

  const {title, artist} = splitArtistAndTitle(rawTitle, channelTitle);
  const thumb =
    item.snippet.thumbnails?.maxres?.url ??
    item.snippet.thumbnails?.high?.url ??
    item.snippet.thumbnails?.medium?.url ??
    null;

  return {
    id: `yt-${videoId}`,
    youtubeId: videoId,
    title,
    artist,
    channelTitle,
    durationSeconds: durationSeconds || 210,
    durationLabel: durationSeconds > 0 ? formatDuration(durationSeconds) : '3:30',
    thumbnail: thumb,
    viewsLabel: formatCompactViews(item.statistics?.viewCount),
    publishedLabel: formatRelativeDate(item.snippet.publishedAt),
    genre,
    source: 'youtube',
    isVideo: true,
  };
}

// ---------------------------------------------------------------------------
// Home Screen Feed Loaders (Strictly NO search.list — uses videos.list,
// channels.list, and playlistItems.list only!)
// Silent fallback when key is absent, quota is exceeded, or network fails.
// ---------------------------------------------------------------------------

export interface TrendingPageResult extends YouTubeFetchResult {
  nextPageToken: string | null;
}

export async function fetchTrendingMusicPage(params: {
  regionCode: string;
  pageToken?: string | null;
  maxResults?: number;
  signal?: AbortSignal;
}): Promise<TrendingPageResult> {
  const {regionCode, pageToken, maxResults = 12, signal} = params;
  const effectiveKey = getBuildTimeApiKey();

  if (!effectiveKey) {
    return {
      tracks: pageToken ? [] : filterMockCatalog('trending'),
      nextPageToken: null,
      usedFallback: true,
    };
  }

  try {
    const url = new URL(`${YT_API_BASE}/videos`);
    url.searchParams.set('part', 'snippet,contentDetails,statistics');
    url.searchParams.set('chart', 'mostPopular');
    url.searchParams.set('videoCategoryId', '10');
    url.searchParams.set('regionCode', regionCode || 'BD');
    url.searchParams.set('maxResults', String(maxResults));
    if (pageToken) {
      url.searchParams.set('pageToken', pageToken);
    }
    url.searchParams.set('key', effectiveKey);

    const res = await fetch(url.toString(), {signal});
    if (!res.ok) {
      return {
        tracks: pageToken ? [] : filterMockCatalog('trending'),
        nextPageToken: null,
        usedFallback: true,
      };
    }

    const data = await res.json();
    const tracks = ((data.items ?? []) as RawYtVideoItem[])
      .map((item) => mapVideoItem(item, 'trending'))
      .filter((t): t is Track => t !== null);

    return {
      tracks,
      nextPageToken: (data.nextPageToken as string | undefined) ?? null,
      usedFallback: false,
    };
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') throw err;
    return {
      tracks: pageToken ? [] : filterMockCatalog('trending'),
      nextPageToken: null,
      usedFallback: true,
    };
  }
}

async function resolveUploadsPlaylists(
  entries: string[],
  apiKey: string,
  signal?: AbortSignal,
): Promise<Map<string, string>> {
  const playlistMap = new Map<string, string>();
  const cleaned = Array.from(new Set(entries.map((e) => e.trim()).filter(Boolean)));
  if (cleaned.length === 0) return playlistMap;

  const channelIds = cleaned.filter((e) => e.startsWith('UC') && !e.startsWith('@'));
  const handles = cleaned.filter((e) => e.startsWith('@'));

  if (channelIds.length > 0) {
    const url = new URL(`${YT_API_BASE}/channels`);
    url.searchParams.set('part', 'contentDetails');
    url.searchParams.set('id', channelIds.slice(0, 50).join(','));
    url.searchParams.set('key', apiKey);
    const res = await fetch(url.toString(), {signal});
    if (res.ok) {
      const data = await res.json();
      for (const item of (data.items ?? []) as Array<{id?: string; contentDetails?: {relatedPlaylists?: {uploads?: string}}}>) {
        const uploads = item.contentDetails?.relatedPlaylists?.uploads;
        if (item.id && uploads) playlistMap.set(item.id, uploads);
      }
    }
  }

  await Promise.all(
    handles.map(async (handle) => {
      try {
        const url = new URL(`${YT_API_BASE}/channels`);
        url.searchParams.set('part', 'contentDetails');
        url.searchParams.set('forHandle', handle);
        url.searchParams.set('key', apiKey);
        const res = await fetch(url.toString(), {signal});
        if (!res.ok) return;
        const data = await res.json();
        const first = data.items?.[0] as {contentDetails?: {relatedPlaylists?: {uploads?: string}}} | undefined;
        const uploads = first?.contentDetails?.relatedPlaylists?.uploads;
        if (uploads) playlistMap.set(handle, uploads);
      } catch {
        // Silent individual handle fallback
      }
    }),
  );

  return playlistMap;
}

async function hydrateVideosById(
  ids: string[],
  genre: GenreKey,
  apiKey: string,
  signal?: AbortSignal,
): Promise<Track[]> {
  if (ids.length === 0) return [];
  const uniqueIds = Array.from(new Set(ids)).slice(0, 50);
  const url = new URL(`${YT_API_BASE}/videos`);
  url.searchParams.set('part', 'snippet,contentDetails,statistics');
  url.searchParams.set('id', uniqueIds.join(','));
  url.searchParams.set('key', apiKey);

  const res = await fetch(url.toString(), {signal});
  if (!res.ok) return [];
  const data = await res.json();
  return ((data.items ?? []) as RawYtVideoItem[])
    .map((item) => mapVideoItem(item, genre))
    .filter((t): t is Track => t !== null);
}

async function fetchRowFromPlaylists(
  playlistIds: string[],
  genre: GenreKey,
  apiKey: string,
  maxPerPlaylist: number,
  signal?: AbortSignal,
): Promise<Track[]> {
  const uniquePlaylists = Array.from(new Set(playlistIds.filter(Boolean)));
  if (uniquePlaylists.length === 0) return [];

  const collected: {videoId: string; publishedAt: number}[] = [];

  await Promise.all(
    uniquePlaylists.map(async (playlistId) => {
      try {
        const url = new URL(`${YT_API_BASE}/playlistItems`);
        url.searchParams.set('part', 'snippet,contentDetails');
        url.searchParams.set('playlistId', playlistId);
        url.searchParams.set('maxResults', String(maxPerPlaylist));
        url.searchParams.set('key', apiKey);

        const res = await fetch(url.toString(), {signal});
        if (!res.ok) return;
        const data = await res.json();
        for (const item of (data.items ?? []) as RawYtVideoItem[]) {
          const vid = item.contentDetails?.videoId ?? item.snippet?.resourceId?.videoId;
          if (!vid) continue;
          const ts = item.snippet?.publishedAt ? new Date(item.snippet.publishedAt).getTime() : 0;
          collected.push({videoId: vid, publishedAt: ts});
        }
      } catch {
        // Silent individual playlist fallback
      }
    }),
  );

  collected.sort((a, b) => b.publishedAt - a.publishedAt);
  const seen = new Set<string>();
  const orderedIds: string[] = [];
  for (const entry of collected) {
    if (seen.has(entry.videoId)) continue;
    seen.add(entry.videoId);
    orderedIds.push(entry.videoId);
    if (orderedIds.length >= 12) break;
  }

  return hydrateVideosById(orderedIds, genre, apiKey, signal);
}

export async function fetchHomeFeed(params: {
  regionCode: string;
  channelLists: ChannelLists;
  signal?: AbortSignal;
}): Promise<HomeFeedData> {
  const {regionCode, channelLists, signal} = params;
  const effectiveKey = getBuildTimeApiKey();

  if (!effectiveKey) {
    return buildMockHomeFeed();
  }

  try {
    const allChannelEntries = [
      ...channelLists.newSongs,
      ...channelLists.bangla,
      ...channelLists.hindi,
      ...channelLists.english,
    ];

    const [trendingRes, uploadsMap] = await Promise.all([
      fetchTrendingMusicPage({
        regionCode,
        maxResults: 12,
        signal,
      }),
      resolveUploadsPlaylists(allChannelEntries, effectiveKey, signal),
    ]);

    if (trendingRes.usedFallback) {
      return buildMockHomeFeed();
    }

    const pickPlaylists = (entries: string[]) =>
      entries.map((e) => uploadsMap.get(e.trim()) ?? '').filter(Boolean);

    const [newSongs, bangla, hindi, english] = await Promise.all([
      fetchRowFromPlaylists(pickPlaylists(channelLists.newSongs), 'trending', effectiveKey, 4, signal),
      fetchRowFromPlaylists(pickPlaylists(channelLists.bangla), 'bangla', effectiveKey, 4, signal),
      fetchRowFromPlaylists(pickPlaylists(channelLists.hindi), 'hindi', effectiveKey, 4, signal),
      fetchRowFromPlaylists(pickPlaylists(channelLists.english), 'english', effectiveKey, 4, signal),
    ]);

    const fallback = buildMockHomeFeed();

    return {
      trending: trendingRes.tracks.length > 0 ? trendingRes.tracks : fallback.trending,
      trendingNextPageToken: trendingRes.nextPageToken,
      newSongs: newSongs.length > 0 ? newSongs : fallback.newSongs,
      bangla: bangla.length > 0 ? bangla : fallback.bangla,
      hindi: hindi.length > 0 ? hindi : fallback.hindi,
      english: english.length > 0 ? english : fallback.english,
      usedFallback: false,
    };
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') throw err;
    return buildMockHomeFeed();
  }
}

// ---------------------------------------------------------------------------
// Optional Search Flow (ONLY invoked when the user actively searches)
// ---------------------------------------------------------------------------

function buildMusicQuery(rawQuery: string, genre: GenreKey): string {
  const chip = GENRE_CHIPS.find((c) => c.key === genre);
  const base = rawQuery.trim() || chip?.query || 'official audio song';
  const lower = base.toLowerCase();
  const musicHint =
    lower.includes('official audio') || lower.includes('lyric') || lower.includes('song')
      ? ''
      : ' official audio';
  return `${base}${musicHint} -vlog -gaming -news -podcast -comedy -prank -reaction`;
}

export async function fetchMusicTracks(params: {
  query: string;
  genre: GenreKey;
  regionCode: string;
  signal?: AbortSignal;
}): Promise<YouTubeFetchResult> {
  const {query, genre, signal} = params;
  const effectiveKey = getBuildTimeApiKey();

  if (!effectiveKey) {
    return {
      tracks: filterMockCatalog(genre, query),
      usedFallback: true,
    };
  }

  try {
    const searchUrl = new URL(`${YT_API_BASE}/search`);
    searchUrl.searchParams.set('part', 'snippet');
    searchUrl.searchParams.set('type', 'video');
    searchUrl.searchParams.set('videoCategoryId', '10');
    searchUrl.searchParams.set('videoEmbeddable', 'true');
    searchUrl.searchParams.set('safeSearch', 'moderate');
    searchUrl.searchParams.set('maxResults', '18');
    searchUrl.searchParams.set('q', buildMusicQuery(query, genre));
    searchUrl.searchParams.set('key', effectiveKey);

    const searchRes = await fetch(searchUrl.toString(), {signal});
    if (!searchRes.ok) {
      return {
        tracks: filterMockCatalog(genre, query),
        usedFallback: true,
      };
    }

    const searchData = await searchRes.json();
    const ids = ((searchData.items ?? []) as RawYtVideoItem[])
      .map((item) => (typeof item.id === 'string' ? item.id : item.id?.videoId))
      .filter((id): id is string => Boolean(id));

    if (ids.length === 0) {
      return {
        tracks: [],
        usedFallback: false,
      };
    }

    const tracks = await hydrateVideosById(ids, genre, effectiveKey, signal);
    return {tracks, usedFallback: false};
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') {
      throw err;
    }
    return {
      tracks: filterMockCatalog(genre, query),
      usedFallback: true,
    };
  }
}
