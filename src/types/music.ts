export type GenreKey =
  | 'trending'
  | 'lofi'
  | 'pop'
  | 'acoustic'
  | 'edm'
  | 'bangla'
  | 'hindi'
  | 'english';

export type RepeatMode = 'off' | 'all' | 'one';

export type TrackSource = 'youtube' | 'local' | 'demo';

export type PlaybackMode = 'youtube-embed' | 'local-audio-queue' | 'demo-fallback';

export type AppTab = 'discover' | 'library' | 'queue' | 'history';

export interface ChannelLists {
  newSongs: string[];
  bangla: string[];
  hindi: string[];
  english: string[];
}

export interface HomeFeedData {
  trending: Track[];
  trendingNextPageToken: string | null;
  newSongs: Track[];
  bangla: Track[];
  hindi: Track[];
  english: Track[];
  usedFallback: boolean;
  errorType?: 'missing_key' | 'quota_exceeded' | 'invalid_key' | 'network' | 'empty';
  errorMessage?: string;
}

export interface HomeFeedCache {
  cacheKey: string;
  updatedAt: number;
  data: HomeFeedData;
}

export interface ProceduralCoverStyle {
  from: string;
  via: string;
  to: string;
  accent: string;
  motif: 'rings' | 'bars' | 'arcs' | 'grid' | 'waves' | 'vinyl';
}

export interface Track {
  id: string;
  title: string;
  artist: string;
  channelTitle: string;
  durationSeconds: number;
  durationLabel: string;
  thumbnail: string | null;
  proceduralCover?: ProceduralCoverStyle;
  viewsLabel: string;
  publishedLabel: string;
  genre: GenreKey;
  source: TrackSource;
  youtubeId?: string;
  streamUrl?: string;
  isDirectStream?: boolean;
  isVideo?: boolean;
  mimeType?: string;
  savedAt?: number;
  hasOfflineMedia?: boolean;
  fileSizeBytes?: number;
}

export interface OfflineTrackRecord {
  id: string;
  track: Track;
  blob?: Blob;
  mimeType?: string;
  fileName?: string;
  fileSizeBytes: number;
  savedAt: number;
}

export interface GenreChip {
  key: GenreKey;
  label: string;
  query: string;
}

export interface HistoryEntry {
  track: Track;
  playedAt: number;
}

export interface AdminPickRaw {
  id: string;
  title?: string;
  channel?: string;
  thumbnail?: string;
  audioUrl?: string;
  streamUrl?: string;
}

export interface PlayerPreferences {
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number;
  muted: boolean;
  regionCode: string;
  audioOnlyMode: boolean;
  keepScreenHintDismissed: boolean;
  channelLists: ChannelLists;
  adminPicksUrl: string;
}

export interface YouTubeFetchResult {
  tracks: Track[];
  usedFallback: boolean;
  errorType?: 'missing_key' | 'quota_exceeded' | 'invalid_key' | 'network' | 'empty';
  errorMessage?: string;
}
