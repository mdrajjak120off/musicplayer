import type {PlaybackMode, Track} from '../types/music';

export interface PlaybackModeMeta {
  id: PlaybackMode;
  label: string;
  shortLabel: string;
  description: string;
  supportsLockScreen: boolean;
  supportsOffline: boolean;
}

export const PLAYBACK_MODE_META: Record<PlaybackMode, PlaybackModeMeta> = {
  'youtube-embed': {
    id: 'youtube-embed',
    label: 'YouTube Embed',
    shortLabel: 'youtube-embed',
    description: 'Streams official YouTube music video inside the player view using YouTube Data API v3 metadata.',
    supportsLockScreen: true,
    supportsOffline: false,
  },
  'local-audio-queue': {
    id: 'local-audio-queue',
    label: 'Local Audio Queue',
    shortLabel: 'local-audio-queue',
    description: 'Plays IndexedDB-stored audio/MP4 through native HTML5 media elements with full Media Session lock-screen controls.',
    supportsLockScreen: true,
    supportsOffline: true,
  },
  'demo-fallback': {
    id: 'demo-fallback',
    label: 'Demo Fallback',
    shortLabel: 'demo-fallback',
    description: 'Plays preloaded browser-generated sample audio through HTML5 <audio> so background play, queue auto-next, and lock-screen controls work immediately.',
    supportsLockScreen: true,
    supportsOffline: true,
  },
};

export interface PlaybackResolution {
  mode: PlaybackMode;
  fallbackReason: string | null;
}

export function resolvePlaybackMode(params: {
  track: Track | null;
  hasLocalBlob: boolean;
  hasDirectStream?: boolean;
  isOnline: boolean;
  preferredOverride?: PlaybackMode | null;
}): PlaybackResolution {
  const {track, hasLocalBlob, hasDirectStream = false, isOnline, preferredOverride} = params;

  if (!track) {
    return {mode: 'demo-fallback', fallbackReason: null};
  }

  // Explicit override requested by user (e.g. testing demo-fallback or switching back)
  if (preferredOverride === 'demo-fallback') {
    return {
      mode: 'demo-fallback',
      fallbackReason: 'Demo sample audio mode active for lock-screen & queue testing.',
    };
  }

  if (hasLocalBlob || hasDirectStream || track.isDirectStream || track.source === 'local') {
    return {
      mode: 'local-audio-queue',
      fallbackReason: preferredOverride === 'youtube-embed'
        ? 'Playing direct ad-free audio stream for uninterrupted playback.'
        : null,
    };
  }

  if (track.source === 'youtube' && track.youtubeId) {
    if (!isOnline) {
      return {
        mode: 'demo-fallback',
        fallbackReason: 'You are offline and this track has no saved file. Switched to demo sample audio.',
      };
    }
    return {
      mode: 'youtube-embed',
      fallbackReason: null,
    };
  }

  return {
    mode: 'demo-fallback',
    fallbackReason: null,
  };
}
