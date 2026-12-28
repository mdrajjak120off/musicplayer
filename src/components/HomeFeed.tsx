import React, {useEffect, useRef, useState} from 'react';
import {
  Bookmark,
  BookmarkCheck,
  Heart,
  ListPlus,
  Loader2,
  Pause,
  Play,
  RefreshCw,
} from 'lucide-react';
import type {HistoryEntry, HomeFeedData, Track} from '../types/music';
import {TrackArtwork} from './TrackArtwork';

interface HomeFeedProps {
  feed: HomeFeedData;
  adminPicks: Track[];
  adminPicksConfigured: boolean;
  adminPicksError: string | null;
  regionLabel: string;
  history: HistoryEntry[];
  favorites: Track[];
  currentTrackId: string | null;
  isPlaying: boolean;
  savedIds: Set<string>;
  favoriteIds: Set<string>;
  isRefreshing: boolean;
  isLoadingMore: boolean;
  lastUpdatedAt: number | null;
  onPlayTrack: (track: Track, list: Track[]) => void;
  onAddToQueue: (track: Track) => void;
  onToggleSaveOffline: (track: Track) => void;
  onToggleFavorite: (track: Track) => void;
  onRefresh: () => Promise<void>;
  onLoadMoreTrending: () => Promise<void>;
  onOpenSettings: () => void;
}

function PlayingBars() {
  return (
    <span className="inline-flex h-3.5 items-end gap-[2px]" aria-hidden="true">
      <span className="eq-bar-1 h-full w-[2.5px] rounded-full bg-white" />
      <span className="eq-bar-2 h-full w-[2.5px] rounded-full bg-white" />
      <span className="eq-bar-3 h-full w-[2.5px] rounded-full bg-white" />
    </span>
  );
}

function formatCacheAge(updatedAt: number | null): string {
  if (!updatedAt) return 'Not synced yet';
  const diffMin = Math.floor((Date.now() - updatedAt) / 60_000);
  if (diffMin < 1) return 'Updated just now';
  if (diffMin < 60) return `Updated ${diffMin}m ago`;
  const hrs = Math.floor(diffMin / 60);
  return `Updated ${hrs}h ago`;
}

interface TrackCardProps {
  track: Track;
  list: Track[];
  isCurrent: boolean;
  isTrackPlaying: boolean;
  isSaved: boolean;
  isFavorite: boolean;
  compact?: boolean;
  onPlayTrack: (track: Track, list: Track[]) => void;
  onAddToQueue: (track: Track) => void;
  onToggleSaveOffline: (track: Track) => void;
  onToggleFavorite: (track: Track) => void;
}

const TrackCard: React.FC<TrackCardProps> = ({
  track,
  list,
  isCurrent,
  isTrackPlaying,
  isSaved,
  isFavorite,
  compact = false,
  onPlayTrack,
  onAddToQueue,
  onToggleSaveOffline,
  onToggleFavorite,
}) => (
  <article className={`group flex flex-col ${compact ? 'w-[244px] shrink-0 sm:w-[264px]' : ''}`}>
    <button
      type="button"
      onClick={() => onPlayTrack(track, list)}
      className={`relative overflow-hidden rounded-xl text-left transition-transform duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5232] cursor-pointer ${
        isCurrent ? 'ring-1 ring-[#FF5232]/70' : ''
      }`}
      aria-label={`Play ${track.title} by ${track.artist}`}
    >
      <TrackArtwork track={track} aspectClass="aspect-video" showDuration>
        <div
          className={`absolute inset-0 flex items-center justify-center transition-opacity duration-200 ${
            isCurrent ? 'bg-black/35 opacity-100' : 'bg-black/30 opacity-0 group-hover:opacity-100'
          }`}
        >
          <span className="flex h-11 w-11 items-center justify-center rounded-full bg-[#FF5232] text-white shadow-lg">
            {isTrackPlaying ? (
              <PlayingBars />
            ) : (
              <Play className="ml-0.5 h-5 w-5 fill-current" />
            )}
          </span>
        </div>
      </TrackArtwork>
    </button>

    <div className="mt-2.5 flex items-start justify-between gap-1.5">
      <button
        type="button"
        onClick={() => onPlayTrack(track, list)}
        className="min-w-0 flex-1 text-left cursor-pointer"
      >
        <h3
          className={`line-clamp-2 text-[14px] font-medium leading-snug transition-colors sm:text-[15px] ${
            isCurrent ? 'text-[#FF6B4F]' : 'text-[#F4F4F6] group-hover:text-white'
          }`}
        >
          {track.title}
        </h3>
        <div className="mt-1 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-[#9898A3]">
          <span className="truncate">{track.artist}</span>
          <span aria-hidden="true">·</span>
          <span className="whitespace-nowrap font-tabular">{track.viewsLabel}</span>
        </div>
      </button>

      <div className="-mr-1.5 flex shrink-0 items-center">
        <button
          type="button"
          onClick={() => onToggleFavorite(track)}
          aria-label={isFavorite ? `Remove ${track.title} from favorites` : `Add ${track.title} to favorites`}
          className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors cursor-pointer ${
            isFavorite ? 'text-[#FF5232] hover:bg-[#FF5232]/12' : 'text-[#8E8E99] hover:bg-white/6 hover:text-white'
          }`}
        >
          <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
        </button>
        <button
          type="button"
          onClick={() => onAddToQueue(track)}
          aria-label={`Add ${track.title} to queue`}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#8E8E99] transition-colors hover:bg-white/6 hover:text-white cursor-pointer"
        >
          <ListPlus className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => onToggleSaveOffline(track)}
          aria-label={isSaved ? `Remove ${track.title} from library` : `Save ${track.title} offline`}
          className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors cursor-pointer ${
            isSaved ? 'text-[#FF6B4F] hover:bg-[#FF5232]/12' : 'text-[#8E8E99] hover:bg-white/6 hover:text-white'
          }`}
        >
          {isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
        </button>
      </div>
    </div>
  </article>
);

interface SectionRailProps {
  title: string;
  subtitle?: string;
  tracks: Track[];
  currentTrackId: string | null;
  isPlaying: boolean;
  savedIds: Set<string>;
  favoriteIds: Set<string>;
  onPlayTrack: (track: Track, list: Track[]) => void;
  onAddToQueue: (track: Track) => void;
  onToggleSaveOffline: (track: Track) => void;
  onToggleFavorite: (track: Track) => void;
}

const SectionRail: React.FC<SectionRailProps> = ({
  title,
  subtitle,
  tracks,
  currentTrackId,
  isPlaying,
  savedIds,
  favoriteIds,
  onPlayTrack,
  onAddToQueue,
  onToggleSaveOffline,
  onToggleFavorite,
}) => {
  if (tracks.length === 0) return null;

  return (
    <section aria-label={title} className="space-y-3.5">
      <div className="flex items-baseline justify-between gap-4 border-b border-white/8 pb-2.5">
        <div className="flex items-baseline gap-2.5 min-w-0">
          <h2 className="font-display text-lg font-semibold text-white sm:text-xl whitespace-nowrap">
            {title}
          </h2>
          {subtitle && (
            <span className="truncate text-xs text-[#8E8E99]">{subtitle}</span>
          )}
        </div>
        <span className="shrink-0 font-mono text-xs text-[#8E8E99] font-tabular">
          {tracks.length}
        </span>
      </div>

      <div className="no-scrollbar -mx-4 flex gap-4 overflow-x-auto px-4 pb-2 sm:mx-0 sm:px-0">
        {tracks.map((track) => (
          <TrackCard
            key={`${title}-${track.id}`}
            track={track}
            list={tracks}
            compact
            isCurrent={currentTrackId === track.id}
            isTrackPlaying={currentTrackId === track.id && isPlaying}
            isSaved={savedIds.has(track.id)}
            isFavorite={favoriteIds.has(track.id)}
            onPlayTrack={onPlayTrack}
            onAddToQueue={onAddToQueue}
            onToggleSaveOffline={onToggleSaveOffline}
            onToggleFavorite={onToggleFavorite}
          />
        ))}
      </div>
    </section>
  );
};

export const HomeFeed: React.FC<HomeFeedProps> = ({
  feed,
  adminPicks,
  adminPicksConfigured,
  adminPicksError,
  regionLabel,
  history,
  favorites,
  currentTrackId,
  isPlaying,
  savedIds,
  favoriteIds,
  isRefreshing,
  isLoadingMore,
  lastUpdatedAt,
  onPlayTrack,
  onAddToQueue,
  onToggleSaveOffline,
  onToggleFavorite,
  onRefresh,
  onLoadMoreTrending,
  onOpenSettings,
}) => {
  const sentinelRef = useRef<HTMLDivElement | null>(null);
  const touchStartYRef = useRef<number | null>(null);
  const [pullDistance, setPullDistance] = useState(0);

  // Pull-to-refresh touch gesture when scrolled to the top of the window
  useEffect(() => {
    const onTouchStart = (e: TouchEvent) => {
      if (window.scrollY <= 4 && !isRefreshing) {
        touchStartYRef.current = e.touches[0]?.clientY ?? null;
      } else {
        touchStartYRef.current = null;
      }
    };

    const onTouchMove = (e: TouchEvent) => {
      if (touchStartYRef.current === null) return;
      const currentY = e.touches[0]?.clientY ?? 0;
      const delta = currentY - touchStartYRef.current;
      if (delta > 0 && window.scrollY <= 4) {
        setPullDistance(Math.min(72, delta * 0.48));
      } else {
        setPullDistance(0);
      }
    };

    const onTouchEnd = () => {
      if (pullDistance >= 54 && !isRefreshing) {
        void onRefresh();
      }
      touchStartYRef.current = null;
      setPullDistance(0);
    };

    window.addEventListener('touchstart', onTouchStart, {passive: true});
    window.addEventListener('touchmove', onTouchMove, {passive: true});
    window.addEventListener('touchend', onTouchEnd, {passive: true});
    return () => {
      window.removeEventListener('touchstart', onTouchStart);
      window.removeEventListener('touchmove', onTouchMove);
      window.removeEventListener('touchend', onTouchEnd);
    };
  }, [pullDistance, isRefreshing, onRefresh]);

  // Infinite scroll for Trending using pageToken
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !feed.trendingNextPageToken || isLoadingMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void onLoadMoreTrending();
        }
      },
      {rootMargin: '280px 0px'},
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [feed.trendingNextPageToken, isLoadingMore, onLoadMoreTrending]);

  const recentTracks = history.map((h) => h.track).slice(0, 12);
  const featured = feed.trending[0] ?? null;
  const moreTrending = featured ? feed.trending.slice(1) : feed.trending;

  return (
    <div className="space-y-9">
      {/* Pull-to-refresh feedback strip */}
      {(pullDistance > 8 || isRefreshing) && (
        <div
          className="flex items-center justify-center gap-2 overflow-hidden text-xs font-medium text-[#D4D4DC] transition-all duration-150"
          style={{height: isRefreshing ? 36 : Math.max(0, Math.round(pullDistance * 0.65))}}
        >
          <RefreshCw
            className={`h-4 w-4 text-[#FF5232] ${isRefreshing ? 'animate-spin' : ''}`}
            style={!isRefreshing ? {transform: `rotate(${pullDistance * 3}deg)`} : undefined}
          />
          <span>
            {isRefreshing
              ? 'Refreshing music feeds...'
              : pullDistance >= 54
                ? 'Release to refresh'
                : 'Pull to refresh'}
          </span>
        </div>
      )}

      {/* Subtle Home Header & Refresh Control */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#9898A3]">
          <span className="font-medium text-[#D4D4DC]">{regionLabel} Music Home</span>
          <span aria-hidden="true">·</span>
          <span>{formatCacheAge(lastUpdatedAt)}</span>
          <span aria-hidden="true">·</span>
          <span>Auto-refreshes every 3h</span>
        </div>
        <button
          type="button"
          onClick={() => void onRefresh()}
          disabled={isRefreshing}
          className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-white/10 bg-[#141418] px-3 text-xs font-medium text-[#E4E4EA] transition-colors hover:bg-[#1E1E25] disabled:opacity-55 cursor-pointer"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRefreshing ? 'animate-spin text-[#FF5232]' : ''}`} />
          <span>{isRefreshing ? 'Refreshing' : 'Refresh'}</span>
        </button>
      </div>

      {/* 0. Admin Picks Row (Top of Home screen, plays via YouTube IFrame Player or direct stream) */}
      {adminPicks.length > 0 ? (
        <div className="space-y-2.5">
          <SectionRail
            title="Admin Picks"
            subtitle="Handpicked music tracks"
            tracks={adminPicks}
            currentTrackId={currentTrackId}
            isPlaying={isPlaying}
            savedIds={savedIds}
            favoriteIds={favoriteIds}
            onPlayTrack={onPlayTrack}
            onAddToQueue={onAddToQueue}
            onToggleSaveOffline={onToggleSaveOffline}
            onToggleFavorite={onToggleFavorite}
          />
          {adminPicksError && (
            <p className="text-xs text-amber-300/90">{adminPicksError}</p>
          )}
        </div>
      ) : adminPicksConfigured && adminPicksError ? (
        <div className="flex flex-col gap-2 rounded-xl border border-white/8 bg-[#141418] px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-xs text-[#B4B4BE]">{adminPicksError}</p>
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex min-h-[36px] shrink-0 items-center gap-1.5 self-start rounded-lg bg-white/8 px-3 text-xs font-medium text-[#F4F4F6] hover:bg-white/14 sm:self-auto cursor-pointer"
          >
            <span>Settings</span>
          </button>
        </div>
      ) : null}

      {/* 1. Featured Trending Spotlight */}
      {featured && (
        <section aria-label="Trending spotlight" className="group grid items-stretch gap-5 overflow-hidden rounded-2xl border border-white/8 bg-[#141418] p-4 sm:p-5 lg:grid-cols-12">
          <button
            type="button"
            onClick={() => onPlayTrack(featured, feed.trending)}
            className="relative overflow-hidden rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5232] lg:col-span-7 cursor-pointer"
            aria-label={`Play ${featured.title} by ${featured.artist}`}
          >
            <TrackArtwork
              track={featured}
              aspectClass="aspect-video lg:aspect-auto lg:h-full lg:min-h-[260px]"
              priority
              showDuration
            >
              <div className="absolute inset-0 flex items-center justify-center bg-black/0 transition-colors duration-200 group-hover:bg-black/25">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-[#FF5232] text-white shadow-xl transition-transform duration-200 group-hover:scale-105">
                  {currentTrackId === featured.id && isPlaying ? (
                    <PlayingBars />
                  ) : (
                    <Play className="ml-0.5 h-6 w-6 fill-current" />
                  )}
                </span>
              </div>
            </TrackArtwork>
          </button>

          <div className="flex flex-col justify-between gap-6 lg:col-span-5 lg:py-2">
            <div className="space-y-3">
              <p className="text-xs font-medium text-[#FF6B4F]">
                Trending in {regionLabel}
              </p>
              <h1 className="font-display text-2xl font-semibold leading-tight tracking-tight text-white [text-wrap:balance] sm:text-3xl">
                {featured.title}
              </h1>
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#9898A3]">
                <span className="font-medium text-[#D4D4DC]">{featured.artist}</span>
                <span aria-hidden="true">·</span>
                <span className="font-tabular">{featured.viewsLabel}</span>
                <span aria-hidden="true">·</span>
                <span>{featured.publishedLabel}</span>
              </div>
              <p className="max-w-md text-sm leading-relaxed text-[#8E8E99]">
                Loaded automatically from official music charts and curated channels with zero search clutter.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => onPlayTrack(featured, feed.trending)}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-[#FF5232] px-5 text-sm font-medium text-white transition-colors hover:bg-[#FF6B4F] whitespace-nowrap cursor-pointer"
              >
                {currentTrackId === featured.id && isPlaying ? (
                  <>
                    <Pause className="h-4 w-4 fill-current" />
                    <span>Pause</span>
                  </>
                ) : (
                  <>
                    <Play className="h-4 w-4 fill-current" />
                    <span>Play Now</span>
                  </>
                )}
              </button>
              <button
                type="button"
                onClick={() => onAddToQueue(featured)}
                className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/5 px-4 text-sm font-medium text-[#F4F4F6] transition-colors hover:bg-white/10 whitespace-nowrap cursor-pointer"
              >
                <ListPlus className="h-4 w-4" />
                <span>Queue</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleFavorite(featured)}
                aria-label={favoriteIds.has(featured.id) ? 'Remove from favorites' : 'Add to favorites'}
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                  favoriteIds.has(featured.id)
                    ? 'border-[#FF5232]/40 bg-[#FF5232]/15 text-[#FF5232]'
                    : 'border-white/12 bg-white/5 text-[#B4B4BE] hover:text-white'
                }`}
              >
                <Heart className={`h-4 w-4 ${favoriteIds.has(featured.id) ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onClick={() => onToggleSaveOffline(featured)}
                aria-label={savedIds.has(featured.id) ? 'Remove from offline library' : 'Save to offline library'}
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                  savedIds.has(featured.id)
                    ? 'border-[#FF5232]/40 bg-[#FF5232]/15 text-[#FF6B4F]'
                    : 'border-white/12 bg-white/5 text-[#B4B4BE] hover:text-white'
                }`}
              >
                {savedIds.has(featured.id) ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
              </button>
            </div>
          </div>
        </section>
      )}

      {/* 2. New Songs Row (official channels uploads playlist) */}
      <SectionRail
        title="New Songs"
        subtitle="Latest uploads from official music channels"
        tracks={feed.newSongs}
        currentTrackId={currentTrackId}
        isPlaying={isPlaying}
        savedIds={savedIds}
        favoriteIds={favoriteIds}
        onPlayTrack={onPlayTrack}
        onAddToQueue={onAddToQueue}
        onToggleSaveOffline={onToggleSaveOffline}
        onToggleFavorite={onToggleFavorite}
      />

      {/* 3. Bangla Row */}
      <SectionRail
        title="Bangla"
        subtitle="Official Bangla music channels"
        tracks={feed.bangla}
        currentTrackId={currentTrackId}
        isPlaying={isPlaying}
        savedIds={savedIds}
        favoriteIds={favoriteIds}
        onPlayTrack={onPlayTrack}
        onAddToQueue={onAddToQueue}
        onToggleSaveOffline={onToggleSaveOffline}
        onToggleFavorite={onToggleFavorite}
      />

      {/* 4. Hindi Row */}
      <SectionRail
        title="Hindi"
        subtitle="Official Hindi music channels"
        tracks={feed.hindi}
        currentTrackId={currentTrackId}
        isPlaying={isPlaying}
        savedIds={savedIds}
        favoriteIds={favoriteIds}
        onPlayTrack={onPlayTrack}
        onAddToQueue={onAddToQueue}
        onToggleSaveOffline={onToggleSaveOffline}
        onToggleFavorite={onToggleFavorite}
      />

      {/* 5. English Row */}
      <SectionRail
        title="English"
        subtitle="Official English music channels"
        tracks={feed.english}
        currentTrackId={currentTrackId}
        isPlaying={isPlaying}
        savedIds={savedIds}
        favoriteIds={favoriteIds}
        onPlayTrack={onPlayTrack}
        onAddToQueue={onAddToQueue}
        onToggleSaveOffline={onToggleSaveOffline}
        onToggleFavorite={onToggleFavorite}
      />

      {/* 6. Recently Played & Favorites */}
      <SectionRail
        title="Recently Played"
        subtitle="Pick up where you left off"
        tracks={recentTracks}
        currentTrackId={currentTrackId}
        isPlaying={isPlaying}
        savedIds={savedIds}
        favoriteIds={favoriteIds}
        onPlayTrack={onPlayTrack}
        onAddToQueue={onAddToQueue}
        onToggleSaveOffline={onToggleSaveOffline}
        onToggleFavorite={onToggleFavorite}
      />

      <SectionRail
        title="Favorites"
        subtitle={favorites.length > 0 ? 'Your hearted songs' : undefined}
        tracks={favorites}
        currentTrackId={currentTrackId}
        isPlaying={isPlaying}
        savedIds={savedIds}
        favoriteIds={favoriteIds}
        onPlayTrack={onPlayTrack}
        onAddToQueue={onAddToQueue}
        onToggleSaveOffline={onToggleSaveOffline}
        onToggleFavorite={onToggleFavorite}
      />

      {/* 7. Full Trending Grid with Infinite Scrolling (pageToken) */}
      {moreTrending.length > 0 && (
        <section aria-label="More Trending music" className="space-y-4">
          <div className="flex items-baseline justify-between gap-4 border-b border-white/8 pb-2.5">
            <h2 className="font-display text-lg font-semibold text-white sm:text-xl">
              Trending Chart · {regionLabel}
            </h2>
            <span className="font-mono text-xs text-[#8E8E99] font-tabular">
              {feed.trending.length} tracks
            </span>
          </div>

          <div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {moreTrending.map((track) => (
              <TrackCard
                key={`trending-grid-${track.id}`}
                track={track}
                list={feed.trending}
                isCurrent={currentTrackId === track.id}
                isTrackPlaying={currentTrackId === track.id && isPlaying}
                isSaved={savedIds.has(track.id)}
                isFavorite={favoriteIds.has(track.id)}
                onPlayTrack={onPlayTrack}
                onAddToQueue={onAddToQueue}
                onToggleSaveOffline={onToggleSaveOffline}
                onToggleFavorite={onToggleFavorite}
              />
            ))}
          </div>

          {/* Infinite Scroll Sentinel / Manual Load More */}
          {feed.trendingNextPageToken && (
            <div ref={sentinelRef} className="flex justify-center pt-4">
              <button
                type="button"
                onClick={() => void onLoadMoreTrending()}
                disabled={isLoadingMore}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/12 bg-[#141418] px-5 text-sm font-medium text-[#F4F4F6] transition-colors hover:bg-[#1E1E25] disabled:opacity-60 cursor-pointer"
              >
                {isLoadingMore && <Loader2 className="h-4 w-4 animate-spin text-[#FF5232]" />}
                <span>{isLoadingMore ? 'Loading more...' : 'Load more Trending'}</span>
              </button>
            </div>
          )}
        </section>
      )}
    </div>
  );
};
