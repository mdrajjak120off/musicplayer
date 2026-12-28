import {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {
  Clock,
  Compass,
  FolderHeart,
  History,
  ListMusic,
  Play,
  Settings2,
  Trash2,
  WifiOff,
} from 'lucide-react';
import {FullPlayerModal} from './components/FullPlayerModal';
import {HomeFeed} from './components/HomeFeed';
import {MusicGrid} from './components/MusicGrid';
import {OfflineLibrary} from './components/OfflineLibrary';
import {PlayerBar} from './components/PlayerBar';
import {PWAInstallButton} from './components/PWAInstallButton';
import {QueueContent, QueueDrawer} from './components/QueueDrawer';
import {SearchBar} from './components/SearchBar';
import {SettingsModal} from './components/SettingsModal';
import {TrackArtwork} from './components/TrackArtwork';
import {
  buildMockHomeFeed,
  GENRE_CHIPS,
  MOCK_MUSIC_CATALOG,
  REGION_OPTIONS,
} from './data/mockCatalog';
import {useOnlineStatus} from './hooks/useOnlineStatus';
import {
  fetchAdminPicks,
  isValidHttpUrl,
  resolveAdminPicksUrl,
} from './services/adminPicks';
import {PLAYBACK_MODE_META, resolvePlaybackMode} from './services/hybridPlaybackEngine';
import {installPopupGuard} from './services/navigationGuard';
import {clearDemoAudioCache, getDemoAudioUrl} from './services/sampleAudioGenerator';
import {
  attachLocalFileToTrack,
  deleteOfflineTrack,
  getAllOfflineTracks,
  getOfflineTrack,
  importNewLocalMedia,
  saveTrackMetadataOffline,
} from './services/offlineDb';
import {
  buildHomeCacheKey,
  HOME_CACHE_TTL_MS,
  loadAdminPicksCache,
  loadCurrentTrackId,
  loadFavorites,
  loadHistory,
  loadHomeCache,
  loadPreferences,
  loadQueue,
  saveAdminPicksCache,
  saveCurrentTrackId,
  saveFavorites,
  saveHistory,
  saveHomeCache,
  savePreferences,
  saveQueue,
} from './services/storage';
import {
  fetchHomeFeed,
  fetchMusicTracks,
  fetchTrendingMusicPage,
  formatDuration,
} from './services/youtubeApi';
import type {
  AppTab,
  ChannelLists,
  GenreKey,
  HistoryEntry,
  HomeFeedData,
  OfflineTrackRecord,
  PlaybackMode,
  PlayerPreferences,
  RepeatMode,
  Track,
} from './types/music';

interface YTPlayerInstance {
  loadVideoById: (id: string) => void;
  playVideo: () => void;
  pauseVideo: () => void;
  seekTo: (seconds: number, allowSeekAhead?: boolean) => void;
  setVolume: (volume: number) => void;
  mute: () => void;
  unMute: () => void;
  getCurrentTime: () => number;
  getDuration: () => number;
  destroy: () => void;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        config: {
          height?: string | number;
          width?: string | number;
          host?: string;
          videoId?: string;
          playerVars?: Record<string, string | number>;
          events?: {
            onReady?: () => void;
            onStateChange?: (event: {data: number}) => void;
            onError?: () => void;
          };
        },
      ) => YTPlayerInstance;
      PlayerState?: {
        ENDED: number;
        PLAYING: number;
        PAUSED: number;
        BUFFERING: number;
      };
    };
    onYouTubeIframeAPIReady?: () => void;
  }
}

function loadYouTubeIframeAPI(): Promise<void> {
  if (typeof window === 'undefined') return Promise.resolve();
  if (window.YT?.Player) return Promise.resolve();

  return new Promise((resolve) => {
    const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
    const prevCallback = window.onYouTubeIframeAPIReady;
    window.onYouTubeIframeAPIReady = () => {
      prevCallback?.();
      resolve();
    };
    if (!existing) {
      const script = document.createElement('script');
      script.src = 'https://www.youtube.com/iframe_api';
      script.async = true;
      document.head.appendChild(script);
    }
  });
}

function readMediaDuration(file: File): Promise<{seconds: number; label: string}> {
  return new Promise((resolve) => {
    const url = URL.createObjectURL(file);
    const el = document.createElement(file.type.startsWith('video/') ? 'video' : 'audio');
    el.preload = 'metadata';
    const done = (secs: number) => {
      URL.revokeObjectURL(url);
      resolve({seconds: secs, label: secs > 0 ? formatDuration(secs) : 'Local'});
    };
    el.onloadedmetadata = () => done(Number.isFinite(el.duration) ? el.duration : 0);
    el.onerror = () => done(0);
    el.src = url;
  });
}

export default function App() {
  const isOnline = useOnlineStatus();

  // Navigation & Modal UI state
  const [activeTab, setActiveTab] = useState<AppTab>('discover');
  const [isFullPlayerOpen, setIsFullPlayerOpen] = useState(false);
  const [isQueueDrawerOpen, setIsQueueDrawerOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Persistent Preferences
  const [prefs, setPrefs] = useState<PlayerPreferences>(() => loadPreferences());

  // Home Feed (cache-first with 3-hour TTL, strictly NO search.list)
  const [homeFeed, setHomeFeed] = useState<HomeFeedData>(() => {
    const cached = loadHomeCache();
    return cached?.data ?? buildMockHomeFeed();
  });
  const [homeUpdatedAt, setHomeUpdatedAt] = useState<number | null>(() => {
    const cached = loadHomeCache();
    return cached?.updatedAt ?? null;
  });
  const [isHomeRefreshing, setIsHomeRefreshing] = useState(false);
  const [isLoadingMoreTrending, setIsLoadingMoreTrending] = useState(false);

  // Admin Picks (cached offline, loaded on app start and pull-to-refresh)
  const [adminPicks, setAdminPicks] = useState<Track[]>(() => {
    const cached = loadAdminPicksCache();
    return cached?.tracks ?? [];
  });
  const [adminPicksError, setAdminPicksError] = useState<string | null>(null);

  // Optional Search state
  const [searchInput, setSearchInput] = useState('');
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [activeGenre, setActiveGenre] = useState<GenreKey>('trending');
  const [searchTracks, setSearchTracks] = useState<Track[]>([]);
  const [isSearchLoading, setIsSearchLoading] = useState(false);

  // Queue, History, Favorites
  const [queue, setQueue] = useState<Track[]>(() => {
    const saved = loadQueue();
    return saved.length > 0 ? saved : MOCK_MUSIC_CATALOG.slice(0, 6);
  });
  const [currentTrackId, setCurrentTrackId] = useState<string | null>(() => {
    const savedId = loadCurrentTrackId();
    return savedId ?? MOCK_MUSIC_CATALOG[0].id;
  });
  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [favorites, setFavorites] = useState<Track[]>(() => loadFavorites());

  // Offline Library (IndexedDB)
  const [offlineRecords, setOfflineRecords] = useState<OfflineTrackRecord[]>([]);

  // Active Playback state
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(MOCK_MUSIC_CATALOG[0].durationSeconds);
  const [localMediaUrl, setLocalMediaUrl] = useState<string | null>(null);
  const [modeOverride, setModeOverride] = useState<PlaybackMode | null>(null);
  const [runtimeFallbackReason, setRuntimeFallbackReason] = useState<string | null>(null);

  // Refs for persistent playback elements
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const ytReadyRef = useRef(false);
  const videoSlotRef = useRef<HTMLDivElement | null>(null);
  const mediaOverlayRef = useRef<HTMLDivElement | null>(null);
  const activeObjectUrlRef = useRef<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const shouldPlayNextRef = useRef(false);
  const handleTrackEndedRef = useRef<() => void>(() => {});
  const isPlayingRef = useRef(isPlaying);
  isPlayingRef.current = isPlaying;

  const savedIds = useMemo(() => new Set(offlineRecords.map((r) => r.id)), [offlineRecords]);
  const favoriteIds = useMemo(() => new Set(favorites.map((t) => t.id)), [favorites]);

  const currentTrack = useMemo<Track | null>(() => {
    if (!currentTrackId) return queue[0] ?? null;
    return (
      queue.find((t) => t.id === currentTrackId) ??
      offlineRecords.find((r) => r.id === currentTrackId)?.track ??
      favorites.find((t) => t.id === currentTrackId) ??
      adminPicks.find((t) => t.id === currentTrackId) ??
      homeFeed.trending.find((t) => t.id === currentTrackId) ??
      homeFeed.newSongs.find((t) => t.id === currentTrackId) ??
      homeFeed.bangla.find((t) => t.id === currentTrackId) ??
      homeFeed.hindi.find((t) => t.id === currentTrackId) ??
      homeFeed.english.find((t) => t.id === currentTrackId) ??
      searchTracks.find((t) => t.id === currentTrackId) ??
      null
    );
  }, [currentTrackId, queue, offlineRecords, favorites, adminPicks, homeFeed, searchTracks]);

  const adminPicksConfigured = useMemo(
    () => isValidHttpUrl(resolveAdminPicksUrl(prefs.adminPicksUrl)),
    [prefs.adminPicksUrl],
  );

  const regionLabel = useMemo(
    () => REGION_OPTIONS.find((r) => r.code === prefs.regionCode)?.label ?? prefs.regionCode,
    [prefs.regionCode],
  );

  const activeGenreLabel = useMemo(
    () => GENRE_CHIPS.find((g) => g.key === activeGenre)?.label ?? 'Trending',
    [activeGenre],
  );

  const playbackResolution = useMemo(
    () =>
      resolvePlaybackMode({
        track: currentTrack,
        hasLocalBlob: Boolean(localMediaUrl),
        hasDirectStream: Boolean(currentTrack?.streamUrl),
        isOnline,
        preferredOverride: modeOverride,
      }),
    [currentTrack, localMediaUrl, isOnline, modeOverride],
  );
  const playbackMode = playbackResolution.mode;
  const fallbackReason = runtimeFallbackReason ?? playbackResolution.fallbackReason;

  const mediaSessionSupported = typeof navigator !== 'undefined' && 'mediaSession' in navigator;

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(null), 2600);
  }, []);

  // Load offline library from IndexedDB & install client-side popup guard on boot
  useEffect(() => {
    void getAllOfflineTracks()
      .then((items) => setOfflineRecords(items))
      .catch(() => {
        // Ignore IndexedDB errors in restricted private browsing modes
      });
    return installPopupGuard(() => {
      showToast('Blocked unexpected pop-up redirect');
    });
  }, [showToast]);

  // Persist localStorage state
  useEffect(() => saveQueue(queue), [queue]);
  useEffect(() => saveCurrentTrackId(currentTrackId), [currentTrackId]);
  useEffect(() => saveHistory(history), [history]);
  useEffect(() => saveFavorites(favorites), [favorites]);
  useEffect(() => savePreferences(prefs), [prefs]);

  // Helper to fetch & cache the Home feed (videos.list + channels.list + playlistItems.list ONLY)
  const refreshHomeFeed = useCallback(
    async (force = false, signal?: AbortSignal) => {
      const cacheKey = buildHomeCacheKey(prefs.regionCode, prefs.channelLists);
      const cached = loadHomeCache();
      const cacheMatches = cached && cached.cacheKey === cacheKey;
      const cacheIsFresh = cacheMatches && Date.now() - cached.updatedAt < HOME_CACHE_TTL_MS;

      if (cacheMatches && !force) {
        setHomeFeed(cached.data);
        setHomeUpdatedAt(cached.updatedAt);
      }

      if (cacheIsFresh && !force) {
        return;
      }

      setIsHomeRefreshing(true);
      try {
        const freshData = await fetchHomeFeed({
          regionCode: prefs.regionCode,
          channelLists: prefs.channelLists,
          signal,
        });
        if (signal?.aborted) return;

        // Silently retain cached live songs if refresh falls back
        if (freshData.usedFallback && cacheMatches) {
          setHomeFeed(cached.data);
          return;
        }

        const now = Date.now();
        setHomeFeed(freshData);
        setHomeUpdatedAt(now);
        if (!freshData.usedFallback) {
          saveHomeCache({
            cacheKey,
            updatedAt: now,
            data: freshData,
          });
        }
      } catch {
        // Silent fallback
      } finally {
        if (!signal?.aborted) setIsHomeRefreshing(false);
      }
    },
    [prefs.regionCode, prefs.channelLists],
  );

  // Load Admin Picks (HTTP GET following redirects, cached in localStorage for offline display)
  const refreshAdminPicks = useCallback(
    async (signal?: AbortSignal) => {
      const resolvedUrl = resolveAdminPicksUrl(prefs.adminPicksUrl);
      const cached = loadAdminPicksCache();
      if (cached && cached.url === resolvedUrl) {
        setAdminPicks(cached.tracks);
      }
      if (!isValidHttpUrl(resolvedUrl)) {
        setAdminPicksError(null);
        if (!cached) setAdminPicks([]);
        return;
      }

      try {
        const result = await fetchAdminPicks(prefs.adminPicksUrl, signal);
        if (signal?.aborted) return;
        if (result.ok) {
          setAdminPicks(result.tracks);
          setAdminPicksError(null);
          saveAdminPicksCache({
            url: resolvedUrl,
            updatedAt: Date.now(),
            tracks: result.tracks,
          });
        } else if (result.errorMessage) {
          setAdminPicksError(result.errorMessage);
        }
      } catch {
        // Aborted
      }
    },
    [prefs.adminPicksUrl],
  );

  // Automatically load Admin Picks on app start (and when URL changes in Settings)
  useEffect(() => {
    const controller = new AbortController();
    void refreshAdminPicks(controller.signal);
    return () => controller.abort();
  }, [refreshAdminPicks]);

  // Automatically load Home feed on app start (cache-first, refresh only if older than 3 hours)
  useEffect(() => {
    const controller = new AbortController();
    void refreshHomeFeed(false, controller.signal);
    return () => controller.abort();
  }, [refreshHomeFeed]);

  // Infinite scroll pagination for Trending (videos.list with pageToken)
  const handleLoadMoreTrending = useCallback(async () => {
    if (!homeFeed.trendingNextPageToken || isLoadingMoreTrending) return;
    setIsLoadingMoreTrending(true);
    try {
      const next = await fetchTrendingMusicPage({
        regionCode: prefs.regionCode,
        pageToken: homeFeed.trendingNextPageToken,
        maxResults: 12,
      });
      if (next.tracks.length > 0 || !next.nextPageToken) {
        setHomeFeed((prev) => {
          const existingIds = new Set(prev.trending.map((t) => t.id));
          const uniqueAdded = next.tracks.filter((t) => !existingIds.has(t.id));
          const updated: HomeFeedData = {
            ...prev,
            trending: [...prev.trending, ...uniqueAdded],
            trendingNextPageToken: next.nextPageToken,
          };
          if (!prev.usedFallback) {
            saveHomeCache({
              cacheKey: buildHomeCacheKey(prefs.regionCode, prefs.channelLists),
              updatedAt: homeUpdatedAt ?? Date.now(),
              data: updated,
            });
          }
          return updated;
        });
      }
    } finally {
      setIsLoadingMoreTrending(false);
    }
  }, [homeFeed.trendingNextPageToken, isLoadingMoreTrending, prefs.regionCode, prefs.channelLists, homeUpdatedAt]);

  // Debounce optional search input
  useEffect(() => {
    const id = window.setTimeout(() => {
      setDebouncedQuery(searchInput);
    }, 380);
    return () => window.clearTimeout(id);
  }, [searchInput]);

  // Optional search query ONLY calls search.list when user enters search text
  useEffect(() => {
    const trimmed = debouncedQuery.trim();
    if (!trimmed) {
      setSearchTracks([]);
      setIsSearchLoading(false);
      return;
    }

    const controller = new AbortController();
    let cancelled = false;

    const run = async () => {
      setIsSearchLoading(true);
      try {
        const result = await fetchMusicTracks({
          query: trimmed,
          genre: activeGenre,
          regionCode: prefs.regionCode,
          signal: controller.signal,
        });
        if (cancelled) return;
        setSearchTracks(result.tracks);
      } catch {
        // Silent fallback
      } finally {
        if (!cancelled) setIsSearchLoading(false);
      }
    };

    void run();
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, [debouncedQuery, activeGenre, prefs.regionCode]);

  // Sync volume & mute to active engine
  useEffect(() => {
    const vol = prefs.muted ? 0 : prefs.volume;
    if (audioRef.current) audioRef.current.volume = vol;
    if (videoRef.current) videoRef.current.volume = vol;
    if (ytPlayerRef.current && ytReadyRef.current) {
      if (prefs.muted) {
        ytPlayerRef.current.mute();
      } else {
        ytPlayerRef.current.unMute();
        ytPlayerRef.current.setVolume(Math.round(prefs.volume * 100));
      }
    }
  }, [prefs.volume, prefs.muted]);

  const recordHistory = useCallback((track: Track) => {
    setHistory((prev) => {
      const filtered = prev.filter((item) => item.track.id !== track.id);
      return [{track, playedAt: Date.now()}, ...filtered].slice(0, 60);
    });
  }, []);

  const stopAllEngines = useCallback(() => {
    if (audioRef.current) audioRef.current.pause();
    if (videoRef.current) videoRef.current.pause();
    if (ytPlayerRef.current && ytReadyRef.current) {
      try {
        ytPlayerRef.current.pauseVideo();
      } catch {
        // Ignore player state errors
      }
    }
  }, []);

  // Select and play a track (resolves local IndexedDB blob if saved offline)
  const playTrackNow = useCallback(
    async (track: Track, listContext?: Track[]) => {
      if (currentTrack?.id === track.id) {
        setIsPlaying((prev) => !prev);
        return;
      }

      stopAllEngines();
      shouldPlayNextRef.current = true;

      if (listContext && listContext.length > 0) {
        setQueue(listContext);
      } else if (!queue.some((q) => q.id === track.id)) {
        setQueue((prev) => [track, ...prev]);
      }

      // Check if an offline Blob is stored for this track
      let effectiveTrack = track;
      let nextObjectUrl: string | null = null;
      try {
        const offlineRec = await getOfflineTrack(track.id);
        if (offlineRec?.blob) {
          nextObjectUrl = URL.createObjectURL(offlineRec.blob);
          effectiveTrack = {
            ...offlineRec.track,
            source: 'local',
            hasOfflineMedia: true,
          };
        }
      } catch {
        // Fall back to original source
      }

      if (activeObjectUrlRef.current) {
        URL.revokeObjectURL(activeObjectUrlRef.current);
        activeObjectUrlRef.current = null;
      }
      if (nextObjectUrl) {
        activeObjectUrlRef.current = nextObjectUrl;
      }

      setLocalMediaUrl(nextObjectUrl);
      setModeOverride(null);
      setRuntimeFallbackReason(null);
      setCurrentTrackId(effectiveTrack.id);
      setCurrentTime(0);
      setDuration(effectiveTrack.durationSeconds > 0 ? effectiveTrack.durationSeconds : 0);
      setIsPlaying(true);
      recordHistory(effectiveTrack);
    },
    [currentTrack?.id, queue, recordHistory, stopAllEngines],
  );

  const playNext = useCallback(() => {
    if (queue.length === 0) return;
    const idx = queue.findIndex((t) => t.id === currentTrackId);

    if (prefs.shuffle && queue.length > 1) {
      let randomIdx = Math.floor(Math.random() * queue.length);
      if (randomIdx === idx) randomIdx = (idx + 1) % queue.length;
      void playTrackNow(queue[randomIdx]);
      return;
    }

    const nextIdx = idx + 1;
    if (nextIdx < queue.length) {
      void playTrackNow(queue[nextIdx]);
    } else if (prefs.repeat === 'all') {
      void playTrackNow(queue[0]);
    } else {
      setIsPlaying(false);
    }
  }, [queue, currentTrackId, prefs.shuffle, prefs.repeat, playTrackNow]);

  const playPrev = useCallback(() => {
    if (currentTime > 4) {
      setCurrentTime(0);
      if (playbackMode === 'youtube-embed' && ytPlayerRef.current && ytReadyRef.current) {
        ytPlayerRef.current.seekTo(0, true);
      } else if (playbackMode === 'local-audio-queue' && currentTrack?.isVideo) {
        if (videoRef.current) videoRef.current.currentTime = 0;
      } else if (audioRef.current) {
        audioRef.current.currentTime = 0;
      }
      return;
    }
    if (queue.length === 0) return;
    const idx = queue.findIndex((t) => t.id === currentTrackId);
    const prevIdx = idx > 0 ? idx - 1 : queue.length - 1;
    void playTrackNow(queue[prevIdx]);
  }, [currentTime, currentTrack, playbackMode, queue, currentTrackId, playTrackNow]);

  const handleTrackEnded = useCallback(() => {
    if (prefs.repeat === 'one' && currentTrack) {
      setCurrentTime(0);
      if (playbackMode === 'youtube-embed' && ytPlayerRef.current && ytReadyRef.current) {
        ytPlayerRef.current.seekTo(0, true);
        ytPlayerRef.current.playVideo();
      } else {
        const el = playbackMode === 'local-audio-queue' && currentTrack.isVideo
          ? videoRef.current
          : audioRef.current;
        if (el) {
          el.currentTime = 0;
          void el.play().catch(() => {});
        }
      }
      return;
    }
    playNext();
  }, [prefs.repeat, currentTrack, playbackMode, playNext]);

  handleTrackEndedRef.current = handleTrackEnded;

  // Drive active playback engine whenever currentTrack, playbackMode, isPlaying, or localMediaUrl changes
  useEffect(() => {
    if (!currentTrack) {
      stopAllEngines();
      return;
    }

    if (playbackMode === 'demo-fallback') {
      if (videoRef.current) videoRef.current.pause();
      if (ytPlayerRef.current && ytReadyRef.current) {
        try {
          ytPlayerRef.current.pauseVideo();
        } catch {
          // Ignore
        }
      }
      const audioEl = audioRef.current;
      if (audioEl) {
        const demoUrl = getDemoAudioUrl(currentTrack.genre, currentTrack.id);
        if (audioEl.src !== demoUrl) {
          audioEl.src = demoUrl;
        }
        audioEl.volume = prefs.muted ? 0 : prefs.volume;
        if (isPlaying) {
          void audioEl.play().catch(() => setIsPlaying(false));
        } else {
          audioEl.pause();
        }
      }
      return;
    }

    const resolvedDirectUrl = localMediaUrl || currentTrack.streamUrl || null;
    if (playbackMode === 'local-audio-queue' && resolvedDirectUrl) {
      if (ytPlayerRef.current && ytReadyRef.current) {
        try {
          ytPlayerRef.current.pauseVideo();
        } catch {
          // Ignore
        }
      }
      const isVid = Boolean(currentTrack.isVideo);
      const activeEl = isVid ? videoRef.current : audioRef.current;
      const otherEl = isVid ? audioRef.current : videoRef.current;
      if (otherEl) otherEl.pause();
      if (activeEl) {
        if (activeEl.src !== resolvedDirectUrl) {
          activeEl.src = resolvedDirectUrl;
        }
        activeEl.volume = prefs.muted ? 0 : prefs.volume;
        if (isPlaying) {
          void activeEl.play().catch(() => setIsPlaying(false));
        } else {
          activeEl.pause();
        }
      }
      return;
    }

    if (playbackMode === 'youtube-embed' && currentTrack.youtubeId) {
      if (audioRef.current) audioRef.current.pause();
      if (videoRef.current) videoRef.current.pause();

      let cancelled = false;
      void loadYouTubeIframeAPI().then(() => {
        if (cancelled || !ytContainerRef.current || !window.YT?.Player) return;
        const videoId = currentTrack.youtubeId as string;

        if (!ytPlayerRef.current) {
          ytPlayerRef.current = new window.YT.Player(ytContainerRef.current, {
            width: '100%',
            height: '100%',
            host: 'https://www.youtube-nocookie.com',
            videoId,
            playerVars: {
              autoplay: shouldPlayNextRef.current || isPlayingRef.current ? 1 : 0,
              playsinline: 1,
              rel: 0,
              modestbranding: 1,
              iv_load_policy: 3,
              enablejsapi: 1,
            },
            events: {
              onReady: () => {
                ytReadyRef.current = true;
                if (prefs.muted) {
                  ytPlayerRef.current?.mute();
                } else {
                  ytPlayerRef.current?.unMute();
                  ytPlayerRef.current?.setVolume(Math.round(prefs.volume * 100));
                }
                if (isPlayingRef.current) {
                  ytPlayerRef.current?.playVideo();
                }
              },
              onStateChange: (event) => {
                const states = window.YT?.PlayerState;
                if (!states) return;
                if (event.data === states.ENDED) {
                  handleTrackEndedRef.current();
                } else if (event.data === states.PLAYING) {
                  setIsPlaying(true);
                  const d = ytPlayerRef.current?.getDuration() ?? 0;
                  if (d > 0) setDuration(d);
                } else if (event.data === states.PAUSED) {
                  setIsPlaying(false);
                }
              },
              onError: () => {
                setModeOverride('demo-fallback');
                setRuntimeFallbackReason(
                  'YouTube embed was blocked or unavailable for this video. Gracefully switched to Demo Fallback sample audio.',
                );
                showToast('Embed unavailable — switched to demo-fallback audio');
              },
            },
          });
        } else if (ytReadyRef.current) {
          if (shouldPlayNextRef.current) {
            ytPlayerRef.current.loadVideoById(videoId);
            shouldPlayNextRef.current = false;
          }
          if (isPlaying) {
            ytPlayerRef.current.playVideo();
          } else {
            ytPlayerRef.current.pauseVideo();
          }
        }
      });

      return () => {
        cancelled = true;
      };
    }
  }, [currentTrack, playbackMode, isPlaying, localMediaUrl, prefs.muted, prefs.volume, showToast, stopAllEngines]);

  // Poll YouTube IFrame position (HTML5 <audio>/<video> modes fire native timeupdate events)
  useEffect(() => {
    if (!isPlaying || !currentTrack || playbackMode !== 'youtube-embed') return;

    const interval = window.setInterval(() => {
      if (!ytPlayerRef.current || !ytReadyRef.current) return;
      const ct = ytPlayerRef.current.getCurrentTime();
      const dur = ytPlayerRef.current.getDuration();
      if (Number.isFinite(ct)) setCurrentTime(ct);
      if (Number.isFinite(dur) && dur > 0) setDuration(dur);
    }, 500);
    return () => window.clearInterval(interval);
  }, [isPlaying, currentTrack, playbackMode]);

  // Position persistent media overlay (YouTube iframe / local video) over FullPlayerModal slot without unmounting
  useEffect(() => {
    const syncPosition = () => {
      const overlay = mediaOverlayRef.current;
      const slot = videoSlotRef.current;
      if (!overlay) return;

      const isVideoActive =
        isFullPlayerOpen &&
        !prefs.audioOnlyMode &&
        currentTrack &&
        (playbackMode === 'youtube-embed' || (playbackMode === 'local-audio-queue' && Boolean(currentTrack.isVideo)));

      if (isVideoActive && slot) {
        const rect = slot.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) {
          overlay.style.opacity = '1';
          overlay.style.pointerEvents = 'auto';
          overlay.style.top = `${rect.top}px`;
          overlay.style.left = `${rect.left}px`;
          overlay.style.width = `${rect.width}px`;
          overlay.style.height = `${rect.height}px`;
          overlay.style.borderRadius = '16px';
          overlay.style.zIndex = '55';
          return;
        }
      }

      // Keep YouTube iframe alive in the background without overlapping UI
      overlay.style.opacity = '0';
      overlay.style.pointerEvents = 'none';
      overlay.style.top = '-9999px';
      overlay.style.left = '-9999px';
      overlay.style.width = '240px';
      overlay.style.height = '135px';
      overlay.style.zIndex = '-1';
    };

    syncPosition();
    const raf = window.requestAnimationFrame(syncPosition);
    window.addEventListener('resize', syncPosition);
    window.addEventListener('scroll', syncPosition, true);
    return () => {
      window.cancelAnimationFrame(raf);
      window.removeEventListener('resize', syncPosition);
      window.removeEventListener('scroll', syncPosition, true);
    };
  }, [isFullPlayerOpen, prefs.audioOnlyMode, currentTrack, playbackMode]);

  // Seek handler
  const handleSeek = useCallback(
    (seconds: number) => {
      setCurrentTime(seconds);
      if (!currentTrack) return;
      if (playbackMode === 'youtube-embed' && ytPlayerRef.current && ytReadyRef.current) {
        ytPlayerRef.current.seekTo(seconds, true);
      } else if (playbackMode === 'local-audio-queue' && currentTrack.isVideo) {
        if (videoRef.current) videoRef.current.currentTime = seconds;
      } else if (audioRef.current) {
        audioRef.current.currentTime = seconds;
      }
    },
    [currentTrack, playbackMode],
  );

  // Media Session API integration (lock-screen / notification metadata + transport controls)
  useEffect(() => {
    if (!mediaSessionSupported || !currentTrack) return;

    const artworkUrl = currentTrack.thumbnail
      ? new URL(currentTrack.thumbnail, window.location.origin).href
      : new URL('/pwa-512x512.png', window.location.origin).href;

    try {
      navigator.mediaSession.metadata = new MediaMetadata({
        title: currentTrack.title,
        artist: currentTrack.artist,
        album: 'SonicTube Studio',
        artwork: [
          {src: artworkUrl, sizes: '512x512', type: currentTrack.thumbnail?.endsWith('.jpg') ? 'image/jpeg' : 'image/png'},
        ],
      });
    } catch {
      // Some older browsers reject unsupported artwork sizes
    }

    navigator.mediaSession.playbackState = isPlaying ? 'playing' : 'paused';

    const safeSetAction = (action: MediaSessionAction, handler: MediaSessionActionHandler | null) => {
      try {
        navigator.mediaSession.setActionHandler(action, handler);
      } catch {
        // Unsupported action on this browser
      }
    };

    safeSetAction('play', () => setIsPlaying(true));
    safeSetAction('pause', () => setIsPlaying(false));
    safeSetAction('previoustrack', playPrev);
    safeSetAction('nexttrack', playNext);
    safeSetAction('seekto', (details) => {
      if (typeof details.seekTime === 'number') handleSeek(details.seekTime);
    });
    safeSetAction('seekbackward', (details) => {
      handleSeek(Math.max(0, currentTime - (details.seekOffset ?? 10)));
    });
    safeSetAction('seekforward', (details) => {
      handleSeek(Math.min(duration || 0, currentTime + (details.seekOffset ?? 10)));
    });
  }, [mediaSessionSupported, currentTrack, isPlaying, playPrev, playNext, handleSeek, currentTime, duration]);

  // Keep lock-screen scrubber position synced
  useEffect(() => {
    if (!mediaSessionSupported || !currentTrack || duration <= 0) return;
    try {
      navigator.mediaSession.setPositionState({
        duration,
        playbackRate: 1,
        position: Math.min(currentTime, duration),
      });
    } catch {
      // Ignore invalid position errors
    }
  }, [mediaSessionSupported, currentTrack, currentTime, duration]);

  // Keyboard shortcuts (Space, Left/Right arrows)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName)) return;
      if (e.code === 'Space' && currentTrack) {
        e.preventDefault();
        setIsPlaying((prev) => !prev);
      } else if (e.code === 'ArrowRight' && currentTrack) {
        handleSeek(Math.min(duration, currentTime + 10));
      } else if (e.code === 'ArrowLeft' && currentTrack) {
        handleSeek(Math.max(0, currentTime - 10));
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [currentTrack, currentTime, duration, handleSeek]);

  // Cleanup object URLs & demo audio cache on unmount
  useEffect(() => {
    return () => {
      clearDemoAudioCache();
      if (activeObjectUrlRef.current) URL.revokeObjectURL(activeObjectUrlRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const handleSwitchPlaybackMode = useCallback(
    (nextMode: PlaybackMode) => {
      setRuntimeFallbackReason(null);
      setCurrentTime(0);
      if (nextMode === 'demo-fallback') {
        setModeOverride('demo-fallback');
        showToast(`Switched to ${PLAYBACK_MODE_META[nextMode].label}`);
      } else {
        setModeOverride(null);
        showToast(`Switched to ${PLAYBACK_MODE_META[nextMode].label}`);
      }
    },
    [showToast],
  );

  // Queue Actions
  const handleAddToQueue = useCallback(
    (track: Track) => {
      setQueue((prev) => {
        if (prev.some((t) => t.id === track.id)) {
          showToast('Already in Up Next queue');
          return prev;
        }
        showToast(`Added "${track.title}" to queue`);
        return [...prev, track];
      });
    },
    [showToast],
  );

  const handleMoveQueueTrack = useCallback((from: number, to: number) => {
    setQueue((prev) => {
      if (to < 0 || to >= prev.length) return prev;
      const copy = [...prev];
      const [item] = copy.splice(from, 1);
      copy.splice(to, 0, item);
      return copy;
    });
  }, []);

  const handleRemoveQueueTrack = useCallback((idx: number) => {
    setQueue((prev) => prev.filter((_, i) => i !== idx));
  }, []);

  const handleClearQueue = useCallback(() => {
    setQueue(currentTrack ? [currentTrack] : []);
    showToast('Cleared upcoming tracks');
  }, [currentTrack, showToast]);

  const handleQueueAll = useCallback(
    (tracks: Track[]) => {
      setQueue(tracks);
      if (tracks.length > 0) {
        void playTrackNow(tracks[0], tracks);
      }
      showToast(`Queued ${tracks.length} offline tracks`);
    },
    [playTrackNow, showToast],
  );

  // Offline Library Actions
  const refreshOfflineLibrary = useCallback(async () => {
    const items = await getAllOfflineTracks();
    setOfflineRecords(items);
  }, []);

  const handleToggleSaveOffline = useCallback(
    async (track: Track) => {
      try {
        if (savedIds.has(track.id)) {
          await deleteOfflineTrack(track.id);
          showToast('Removed from Offline Library');
        } else {
          await saveTrackMetadataOffline(track);
          showToast('Saved to Offline Library');
        }
        await refreshOfflineLibrary();
      } catch {
        showToast('Could not access browser offline storage');
      }
    },
    [savedIds, refreshOfflineLibrary, showToast],
  );

  const handleImportNewFiles = useCallback(
    async (files: FileList) => {
      let imported = 0;
      for (const file of Array.from(files)) {
        const meta = await readMediaDuration(file);
        await importNewLocalMedia(file, meta.seconds, meta.label);
        imported += 1;
      }
      await refreshOfflineLibrary();
      showToast(`Imported ${imported} ${imported === 1 ? 'file' : 'files'} for offline playback`);
    },
    [refreshOfflineLibrary, showToast],
  );

  const handleAttachFileToRecord = useCallback(
    async (trackId: string, file: File) => {
      await attachLocalFileToTrack(trackId, file);
      await refreshOfflineLibrary();
      showToast('Attached local file for offline & lock-screen playback');
    },
    [refreshOfflineLibrary, showToast],
  );

  const handleDeleteOfflineRecord = useCallback(
    async (trackId: string) => {
      await deleteOfflineTrack(trackId);
      await refreshOfflineLibrary();
      showToast('Deleted from Offline Library');
    },
    [refreshOfflineLibrary, showToast],
  );

  const handleToggleFavorite = useCallback(
    (track: Track) => {
      setFavorites((prev) => {
        if (prev.some((t) => t.id === track.id)) {
          showToast('Removed from Favorites');
          return prev.filter((t) => t.id !== track.id);
        }
        showToast('Added to Favorites');
        return [track, ...prev];
      });
    },
    [showToast],
  );

  const handleSaveChannelLists = useCallback(
    (channelLists: ChannelLists) => {
      setPrefs((prev) => ({...prev, channelLists}));
      showToast('Updated official channel lists');
    },
    [showToast],
  );

  const handleSaveAdminPicksUrl = useCallback(
    (adminPicksUrl: string) => {
      setPrefs((prev) => ({...prev, adminPicksUrl}));
    },
    [],
  );

  const handleCycleRepeat = useCallback(() => {
    const order: RepeatMode[] = ['off', 'all', 'one'];
    setPrefs((prev) => ({
      ...prev,
      repeat: order[(order.indexOf(prev.repeat) + 1) % order.length],
    }));
  }, []);

  const nextTrackTitle = useMemo(() => {
    if (queue.length < 2) return undefined;
    const idx = queue.findIndex((t) => t.id === currentTrackId);
    if (idx === -1) return queue[0]?.title;
    if (idx + 1 < queue.length) return queue[idx + 1]?.title;
    return prefs.repeat === 'all' ? queue[0]?.title : undefined;
  }, [queue, currentTrackId, prefs.repeat]);

  const navItems: {id: AppTab; label: string; icon: typeof Compass}[] = [
    {id: 'discover', label: 'Discover', icon: Compass},
    {id: 'library', label: 'Library', icon: FolderHeart},
    {id: 'queue', label: 'Queue', icon: ListMusic},
    {id: 'history', label: 'History', icon: History},
  ];

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-[#F4F4F6]">
      {/* Persistent HTML5 Audio Element for local-audio-queue & demo-fallback */}
      <audio
        ref={audioRef}
        preload="auto"
        onTimeUpdate={(e) => {
          if (playbackMode === 'demo-fallback' || (playbackMode === 'local-audio-queue' && !currentTrack?.isVideo)) {
            setCurrentTime(e.currentTarget.currentTime);
          }
        }}
        onLoadedMetadata={(e) => {
          if (
            (playbackMode === 'demo-fallback' || (playbackMode === 'local-audio-queue' && !currentTrack?.isVideo)) &&
            Number.isFinite(e.currentTarget.duration) &&
            e.currentTarget.duration > 0
          ) {
            setDuration(e.currentTarget.duration);
          }
        }}
        onEnded={handleTrackEnded}
        className="hidden"
      />

      {/* Persistent Video & YouTube IFrame Overlay (never unmounts, avoids iframe reload) */}
      <div
        ref={mediaOverlayRef}
        className="fixed overflow-hidden bg-black transition-opacity duration-150"
        style={{top: '-9999px', left: '-9999px', width: '240px', height: '135px', opacity: 0, pointerEvents: 'none'}}
      >
        <div
          ref={ytContainerRef}
          className={`h-full w-full ${playbackMode === 'youtube-embed' ? 'block' : 'hidden'}`}
        />
        <video
          ref={videoRef}
          playsInline
          controls={false}
          onTimeUpdate={(e) => {
            if (playbackMode === 'local-audio-queue' && currentTrack?.isVideo) {
              setCurrentTime(e.currentTarget.currentTime);
            }
          }}
          onLoadedMetadata={(e) => {
            if (
              playbackMode === 'local-audio-queue' &&
              currentTrack?.isVideo &&
              Number.isFinite(e.currentTarget.duration)
            ) {
              setDuration(e.currentTarget.duration);
            }
          }}
          onEnded={handleTrackEnded}
          onClick={() => setIsPlaying((prev) => !prev)}
          className={`h-full w-full object-contain ${
            playbackMode === 'local-audio-queue' && currentTrack?.isVideo ? 'block cursor-pointer' : 'hidden'
          }`}
        />
      </div>

      {/* Top Navigation Bar (Strict 3-Zone Contract) */}
      <header className="pt-safe sticky top-0 z-30 border-b border-white/8 bg-[#0B0B0D]/90 backdrop-blur-xl">
        <div className="mx-auto flex h-14 max-w-[1440px] items-center justify-between gap-6 px-4 sm:px-6 md:h-16">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('discover')}
            className="font-display text-lg font-bold tracking-tight text-white whitespace-nowrap shrink-0 cursor-pointer"
          >
            SonicTube <span className="text-[#FF5232]">Studio</span>
          </button>

          {/* Zone 2: Desktop Single-line Nav Links */}
          <nav aria-label="Primary navigation" className="hidden items-center gap-7 md:flex">
            {navItems.map((item) => {
              const isActive = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`relative py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    isActive ? 'text-white' : 'text-[#9898A3] hover:text-white'
                  }`}
                >
                  {item.label}
                  {isActive && (
                    <span className="absolute inset-x-0 -bottom-[19px] h-[2px] rounded-full bg-[#FF5232]" />
                  )}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action */}
          <div className="flex items-center gap-2 shrink-0">
            <div className="hidden lg:block">
              <PWAInstallButton compact />
            </div>
            <button
              type="button"
              onClick={() => setIsSettingsOpen(true)}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-white/12 bg-[#141418] px-3.5 text-xs font-medium text-[#F4F4F6] transition-colors hover:bg-[#1E1E25] whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Settings2 className="h-3.5 w-3.5 text-[#FF6B4F]" />
              <span>Settings</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className={`mx-auto max-w-[1440px] px-4 py-6 sm:px-6 ${currentTrack ? 'pb-36 md:pb-28' : 'pb-24 md:pb-12'}`}>
        {activeTab === 'discover' && (
          <div className="space-y-7">
            <SearchBar
              query={searchInput}
              onQueryChange={setSearchInput}
              onSubmitSearch={(val) => setDebouncedQuery(val)}
              activeGenre={activeGenre}
              onSelectGenre={(g) => setActiveGenre(g)}
              regionCode={prefs.regionCode}
              onRegionChange={(code) => setPrefs((prev) => ({...prev, regionCode: code}))}
              isLoading={Boolean(debouncedQuery.trim()) && isSearchLoading}
              showGenreChips={Boolean(debouncedQuery.trim())}
            />

            {debouncedQuery.trim() ? (
              <MusicGrid
                tracks={searchTracks}
                currentTrackId={currentTrack?.id ?? null}
                isPlaying={isPlaying}
                savedIds={savedIds}
                isLoading={isSearchLoading}
                query={debouncedQuery}
                activeGenreLabel={activeGenreLabel}
                onPlayTrack={(track, list) => void playTrackNow(track, list)}
                onAddToQueue={handleAddToQueue}
                onToggleSaveOffline={(track) => void handleToggleSaveOffline(track)}
              />
            ) : (
              <HomeFeed
                feed={homeFeed}
                adminPicks={adminPicks}
                adminPicksConfigured={adminPicksConfigured}
                adminPicksError={adminPicksError}
                regionLabel={regionLabel}
                history={history}
                favorites={favorites}
                currentTrackId={currentTrack?.id ?? null}
                isPlaying={isPlaying}
                savedIds={savedIds}
                favoriteIds={favoriteIds}
                isRefreshing={isHomeRefreshing}
                isLoadingMore={isLoadingMoreTrending}
                lastUpdatedAt={homeUpdatedAt}
                onPlayTrack={(track, list) => void playTrackNow(track, list)}
                onAddToQueue={handleAddToQueue}
                onToggleSaveOffline={(track) => void handleToggleSaveOffline(track)}
                onToggleFavorite={handleToggleFavorite}
                onRefresh={async () => {
                  await Promise.all([refreshHomeFeed(true), refreshAdminPicks()]);
                }}
                onLoadMoreTrending={handleLoadMoreTrending}
                onOpenSettings={() => setIsSettingsOpen(true)}
              />
            )}
          </div>
        )}

        {activeTab === 'library' && (
          <OfflineLibrary
            records={offlineRecords}
            currentTrackId={currentTrack?.id ?? null}
            isPlaying={isPlaying}
            onImportNewFiles={handleImportNewFiles}
            onAttachFileToRecord={handleAttachFileToRecord}
            onPlayTrack={(track, list) => void playTrackNow(track, list)}
            onQueueAll={handleQueueAll}
            onDeleteRecord={handleDeleteOfflineRecord}
          />
        )}

        {activeTab === 'queue' && (
          <section aria-label="Play queue" className="mx-auto max-w-3xl space-y-6">
            <div>
              <h1 className="font-display text-2xl font-semibold text-white">Up Next</h1>
              <p className="mt-1 text-sm text-[#9898A3]">
                Persistent queue saved locally. Tracks advance automatically when finished.
              </p>
            </div>
            <div className="rounded-2xl border border-white/8 bg-[#141418] p-5">
              <QueueContent
                queue={queue}
                currentTrackId={currentTrack?.id ?? null}
                isPlaying={isPlaying}
                shuffle={prefs.shuffle}
                repeat={prefs.repeat}
                onPlayTrack={(track) => void playTrackNow(track)}
                onMoveTrack={handleMoveQueueTrack}
                onRemoveTrack={handleRemoveQueueTrack}
                onClearQueue={handleClearQueue}
                onToggleShuffle={() => setPrefs((prev) => ({...prev, shuffle: !prev.shuffle}))}
                onCycleRepeat={handleCycleRepeat}
              />
            </div>
          </section>
        )}

        {activeTab === 'history' && (
          <section aria-label="Listening history" className="mx-auto max-w-3xl space-y-6">
            <div className="flex items-end justify-between gap-4">
              <div>
                <h1 className="font-display text-2xl font-semibold text-white">Recently Played</h1>
                <p className="mt-1 text-sm text-[#9898A3]">
                  Your listening history stored in this browser.
                </p>
              </div>
              {history.length > 0 && (
                <button
                  type="button"
                  onClick={() => {
                    setHistory([]);
                    showToast('Listening history cleared');
                  }}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/10 bg-[#141418] px-3.5 text-xs font-medium text-[#B4B4BE] transition-colors hover:bg-white/6 hover:text-white cursor-pointer"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  <span>Clear History</span>
                </button>
              )}
            </div>

            {history.length === 0 ? (
              <div className="flex flex-col items-center justify-center rounded-2xl border border-white/8 bg-[#141418] px-6 py-16 text-center">
                <Clock className="h-8 w-8 text-[#6E6E78]" />
                <p className="mt-3 font-display text-base font-medium text-white">No tracks played yet</p>
                <p className="mt-1 text-xs text-[#9898A3]">
                  Start listening from Discover or your Offline Library to build your history.
                </p>
              </div>
            ) : (
              <ul className="divide-y divide-white/8 rounded-2xl border border-white/8 bg-[#141418]">
                {history.map((entry) => (
                  <li key={`${entry.track.id}-${entry.playedAt}`}>
                    <button
                      type="button"
                      onClick={() => void playTrackNow(entry.track)}
                      className="group flex w-full items-center gap-3.5 p-3.5 text-left transition-colors hover:bg-white/[0.03] cursor-pointer"
                    >
                      <div className="relative shrink-0 overflow-hidden rounded-lg">
                        <TrackArtwork track={entry.track} aspectClass="h-12 w-20" />
                        <div className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition-opacity group-hover:opacity-100">
                          <Play className="ml-0.5 h-4 w-4 fill-white text-white" />
                        </div>
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-white">{entry.track.title}</p>
                        <p className="mt-0.5 truncate text-xs text-[#9898A3]">
                          {entry.track.artist} · <span className="font-mono font-tabular">{entry.track.durationLabel}</span>
                        </p>
                      </div>
                    </button>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </main>

      {/* Sticky Mini-Player Dock */}
      <PlayerBar
        currentTrack={currentTrack}
        playbackMode={playbackMode}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        shuffle={prefs.shuffle}
        repeat={prefs.repeat}
        volume={prefs.volume}
        muted={prefs.muted}
        queueCount={queue.length}
        isSaved={currentTrack ? savedIds.has(currentTrack.id) : false}
        isFavorite={currentTrack ? favoriteIds.has(currentTrack.id) : false}
        mediaSessionActive={mediaSessionSupported}
        onTogglePlay={() => setIsPlaying((prev) => !prev)}
        onPrev={playPrev}
        onNext={playNext}
        onSeek={handleSeek}
        onToggleShuffle={() => setPrefs((prev) => ({...prev, shuffle: !prev.shuffle}))}
        onCycleRepeat={handleCycleRepeat}
        onVolumeChange={(val) => setPrefs((prev) => ({...prev, volume: val, muted: val === 0}))}
        onToggleMute={() => setPrefs((prev) => ({...prev, muted: !prev.muted}))}
        onToggleSave={() => currentTrack && void handleToggleSaveOffline(currentTrack)}
        onToggleFavorite={() => currentTrack && handleToggleFavorite(currentTrack)}
        onOpenQueue={() => setIsQueueDrawerOpen(true)}
        onOpenFullPlayer={() => setIsFullPlayerOpen(true)}
      />

      {/* Mobile Fixed Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="pb-safe fixed bottom-0 left-0 right-0 z-40 border-t border-white/10 bg-[#0E0E12]/95 backdrop-blur-xl md:hidden"
      >
        <div className="grid h-14 grid-cols-4 items-center">
          <button
            type="button"
            onClick={() => setActiveTab('discover')}
            className={`flex h-full flex-col items-center justify-center gap-0.5 cursor-pointer ${
              activeTab === 'discover' ? 'text-[#FF5232]' : 'text-[#8E8E99]'
            }`}
          >
            <Compass className="h-5 w-5" />
            <span className="text-[10px] font-medium">Discover</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('library')}
            className={`flex h-full flex-col items-center justify-center gap-0.5 cursor-pointer ${
              activeTab === 'library' ? 'text-[#FF5232]' : 'text-[#8E8E99]'
            }`}
          >
            <FolderHeart className="h-5 w-5" />
            <span className="text-[10px] font-medium">Library</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('queue')}
            className={`flex h-full flex-col items-center justify-center gap-0.5 cursor-pointer ${
              activeTab === 'queue' ? 'text-[#FF5232]' : 'text-[#8E8E99]'
            }`}
          >
            <ListMusic className="h-5 w-5" />
            <span className="text-[10px] font-medium">Queue</span>
          </button>
          <button
            type="button"
            onClick={() => setIsSettingsOpen(true)}
            className="flex h-full flex-col items-center justify-center gap-0.5 text-[#8E8E99] cursor-pointer"
          >
            <Settings2 className="h-5 w-5" />
            <span className="text-[10px] font-medium">Settings</span>
          </button>
        </div>
      </nav>

      {/* Full-Screen Player Modal */}
      <FullPlayerModal
        isOpen={isFullPlayerOpen}
        onClose={() => setIsFullPlayerOpen(false)}
        currentTrack={currentTrack}
        playbackMode={playbackMode}
        fallbackReason={fallbackReason}
        isPlaying={isPlaying}
        currentTime={currentTime}
        duration={duration}
        shuffle={prefs.shuffle}
        repeat={prefs.repeat}
        volume={prefs.volume}
        muted={prefs.muted}
        audioOnlyMode={prefs.audioOnlyMode}
        isSaved={currentTrack ? savedIds.has(currentTrack.id) : false}
        isFavorite={currentTrack ? favoriteIds.has(currentTrack.id) : false}
        mediaSessionSupported={mediaSessionSupported}
        queueCount={queue.length}
        nextTrackTitle={nextTrackTitle}
        onTogglePlay={() => setIsPlaying((prev) => !prev)}
        onPrev={playPrev}
        onNext={playNext}
        onSeek={handleSeek}
        onToggleShuffle={() => setPrefs((prev) => ({...prev, shuffle: !prev.shuffle}))}
        onCycleRepeat={handleCycleRepeat}
        onVolumeChange={(val) => setPrefs((prev) => ({...prev, volume: val, muted: val === 0}))}
        onToggleMute={() => setPrefs((prev) => ({...prev, muted: !prev.muted}))}
        onToggleAudioOnly={() => setPrefs((prev) => ({...prev, audioOnlyMode: !prev.audioOnlyMode}))}
        onSwitchPlaybackMode={handleSwitchPlaybackMode}
        onToggleSave={() => currentTrack && void handleToggleSaveOffline(currentTrack)}
        onToggleFavorite={() => currentTrack && handleToggleFavorite(currentTrack)}
        onOpenQueue={() => setIsQueueDrawerOpen(true)}
        videoSlotRef={videoSlotRef}
      />

      {/* Up Next Queue Drawer */}
      <QueueDrawer
        isOpen={isQueueDrawerOpen}
        onClose={() => setIsQueueDrawerOpen(false)}
        queue={queue}
        currentTrackId={currentTrack?.id ?? null}
        isPlaying={isPlaying}
        shuffle={prefs.shuffle}
        repeat={prefs.repeat}
        onPlayTrack={(track) => void playTrackNow(track)}
        onMoveTrack={handleMoveQueueTrack}
        onRemoveTrack={handleRemoveQueueTrack}
        onClearQueue={handleClearQueue}
        onToggleShuffle={() => setPrefs((prev) => ({...prev, shuffle: !prev.shuffle}))}
        onCycleRepeat={handleCycleRepeat}
      />

      {/* User Preferences Modal (zero API key UI) */}
      <SettingsModal
        isOpen={isSettingsOpen}
        onClose={() => setIsSettingsOpen(false)}
        regionCode={prefs.regionCode}
        onRegionChange={(code) => setPrefs((prev) => ({...prev, regionCode: code}))}
        channelLists={prefs.channelLists}
        onSaveChannelLists={handleSaveChannelLists}
        adminPicksUrl={prefs.adminPicksUrl}
        onSaveAdminPicksUrl={handleSaveAdminPicksUrl}
      />

      {/* Offline Connectivity Indicator */}
      {!isOnline && (
        <div className="fixed left-4 top-16 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3 py-1.5 text-xs font-medium text-white shadow-lg">
          <WifiOff className="h-3.5 w-3.5" />
          <span>Offline mode — Local IndexedDB library ready</span>
        </div>
      )}

      {/* Subtle Action Toast */}
      {toast && (
        <div
          role="status"
          className="pointer-events-none fixed bottom-32 left-1/2 z-[75] -translate-x-1/2 rounded-xl border border-white/12 bg-[#1C1C22]/95 px-4 py-2 text-xs font-medium text-white shadow-xl backdrop-blur-md md:bottom-24"
        >
          {toast}
        </div>
      )}
    </div>
  );
}
