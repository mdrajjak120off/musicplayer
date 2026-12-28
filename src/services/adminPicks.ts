import type {AdminPickRaw, Track} from '../types/music';

export const DEFAULT_ADMIN_PICKS_URL =
  'https://script.google.com/macros/s/AKfycby-08d7_uWUsSJ73kRM_phMbtgcZJe3SM0x_OwXX00qwdMbLjV6yEEDkI5S4O9tMpRT9A/exec';

export const ADMIN_PICKS_PLACEHOLDER = DEFAULT_ADMIN_PICKS_URL;

export function resolveAdminPicksUrl(userUrl: string): string {
  const trimmed = (userUrl ?? '').trim();
  if (trimmed && trimmed !== 'PASTE_WEB_APP_URL') {
    return trimmed;
  }
  const envUrl = ((import.meta.env.VITE_ADMIN_PICKS_URL as string | undefined) ?? '').trim();
  if (envUrl && envUrl !== 'PASTE_WEB_APP_URL') {
    return envUrl;
  }
  return DEFAULT_ADMIN_PICKS_URL;
}

export function isValidHttpUrl(url: string): boolean {
  if (!url || url === 'PASTE_WEB_APP_URL') return false;
  try {
    const parsed = new URL(url);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function extractYouTubeVideoId(rawId: string): string {
  const trimmed = rawId.trim();
  if (!trimmed) return '';
  if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) return trimmed;
  try {
    const u = new URL(trimmed);
    const vParam = u.searchParams.get('v');
    if (vParam) return vParam;
    if (u.hostname.includes('youtu.be')) {
      return u.pathname.replace(/^\//, '').split('/')[0] ?? '';
    }
    const embedMatch = /\/(?:embed|shorts)\/([a-zA-Z0-9_-]{11})/.exec(u.pathname);
    if (embedMatch) return embedMatch[1];
  } catch {
    // Not a URL, fall back to raw string
  }
  return trimmed;
}

export interface AdminPicksFetchResult {
  tracks: Track[];
  configured: boolean;
  ok: boolean;
  errorMessage: string | null;
}

function isDirectMediaUrl(raw?: string): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  if (!isValidHttpUrl(trimmed)) return false;
  return /\.(mp3|m4a|wav|ogg|flac|aac|opus|mp4)(\?|#|$)/i.test(trimmed);
}

export async function fetchAdminPicks(
  rawUrl: string,
  signal?: AbortSignal,
): Promise<AdminPicksFetchResult> {
  const resolved = resolveAdminPicksUrl(rawUrl);
  if (!isValidHttpUrl(resolved)) {
    return {
      tracks: [],
      configured: false,
      ok: false,
      errorMessage: null,
    };
  }

  try {
    const res = await fetch(resolved, {
      method: 'GET',
      redirect: 'follow',
      signal,
    });

    if (!res.ok) {
      return {
        tracks: [],
        configured: true,
        ok: false,
        errorMessage: `Admin Picks returned HTTP ${res.status}. Showing cached picks if available.`,
      };
    }

    const payload: unknown = await res.json();
    if (!Array.isArray(payload)) {
      return {
        tracks: [],
        configured: true,
        ok: false,
        errorMessage: 'Admin Picks response must be a JSON array of {id, title, channel, thumbnail}.',
      };
    }

    const seen = new Set<string>();
    const tracks: Track[] = [];

    for (const item of payload as AdminPickRaw[]) {
      if (!item || typeof item !== 'object' || typeof item.id !== 'string') continue;
      const directCandidate =
        (typeof item.audioUrl === 'string' && item.audioUrl.trim()) ||
        (typeof item.streamUrl === 'string' && item.streamUrl.trim()) ||
        (isDirectMediaUrl(item.id) ? item.id.trim() : '');
      const hasDirectStream = Boolean(directCandidate && isValidHttpUrl(directCandidate));

      const youtubeId = hasDirectStream ? '' : extractYouTubeVideoId(item.id);
      const dedupeKey = hasDirectStream ? directCandidate : youtubeId;
      if (!dedupeKey || seen.has(dedupeKey)) continue;
      seen.add(dedupeKey);

      const channel = (item.channel ?? '').trim() || 'Admin Pick';
      const title = (item.title ?? '').trim() || 'Untitled Track';
      const thumb =
        typeof item.thumbnail === 'string' && item.thumbnail.trim()
          ? item.thumbnail.trim()
          : youtubeId
            ? `https://i.ytimg.com/vi/${youtubeId}/hqdefault.jpg`
            : null;
      const isMp4 = hasDirectStream && /\.mp4(\?|#|$)/i.test(directCandidate);

      tracks.push({
        id: hasDirectStream
          ? `admin-stream-${encodeURIComponent(directCandidate).slice(-24)}`
          : `admin-${youtubeId}`,
        youtubeId: youtubeId || undefined,
        streamUrl: hasDirectStream ? directCandidate : undefined,
        isDirectStream: hasDirectStream,
        title,
        artist: channel,
        channelTitle: channel,
        durationSeconds: 0,
        durationLabel: hasDirectStream ? 'Direct' : 'Pick',
        thumbnail: thumb,
        viewsLabel: hasDirectStream ? 'Direct Ad-Free' : 'Admin Pick',
        publishedLabel: 'Curated',
        genre: 'trending',
        source: hasDirectStream ? 'local' : 'youtube',
        isVideo: hasDirectStream ? isMp4 : true,
      });
    }

    return {
      tracks,
      configured: true,
      ok: true,
      errorMessage: null,
    };
  } catch (err) {
    if ((err as Error)?.name === 'AbortError') throw err;
    return {
      tracks: [],
      configured: true,
      ok: false,
      errorMessage: 'Offline or unable to load Admin Picks. Showing cached picks if available.',
    };
  }
}
