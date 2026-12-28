import React from 'react';
import {Bookmark, BookmarkCheck, ListPlus, Pause, Play} from 'lucide-react';
import {TrackArtwork} from './TrackArtwork';
import type {Track} from '../types/music';

interface MusicGridProps {
  tracks: Track[];
  currentTrackId: string | null;
  isPlaying: boolean;
  savedIds: Set<string>;
  isLoading: boolean;
  query: string;
  activeGenreLabel: string;
  onPlayTrack: (track: Track, list: Track[]) => void;
  onAddToQueue: (track: Track) => void;
  onToggleSaveOffline: (track: Track) => void;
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

export const MusicGrid: React.FC<MusicGridProps> = ({
  tracks,
  currentTrackId,
  isPlaying,
  savedIds,
  isLoading,
  query,
  activeGenreLabel,
  onPlayTrack,
  onAddToQueue,
  onToggleSaveOffline,
}) => {
  const featured = !isLoading && !query.trim() && tracks.length >= 4 ? tracks[0] : null;
  const gridTracks = featured ? tracks.slice(1) : tracks;

  return (
    <section aria-label="Music feed" className="space-y-6">

      {/* Featured Spotlight Track */}
      {featured && (
        <div className="group grid items-stretch gap-5 overflow-hidden rounded-2xl border border-white/8 bg-[#141418] p-4 sm:p-5 lg:grid-cols-12">
          <button
            type="button"
            onClick={() => onPlayTrack(featured, tracks)}
            className="relative overflow-hidden rounded-xl text-left focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5232] lg:col-span-7 cursor-pointer"
            aria-label={`Play ${featured.title} by ${featured.artist}`}
          >
            <TrackArtwork track={featured} aspectClass="aspect-video lg:aspect-auto lg:h-full lg:min-h-[260px]" priority showDuration>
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
                Featured {activeGenreLabel}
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
                Curated music-only stream with continuous Up Next playback and lock-screen media controls.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => onPlayTrack(featured, tracks)}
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
                <span>Add to Queue</span>
              </button>
              <button
                type="button"
                onClick={() => onToggleSaveOffline(featured)}
                aria-label={savedIds.has(featured.id) ? 'Remove from offline library' : 'Save to offline library'}
                className={`inline-flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                  savedIds.has(featured.id)
                    ? 'border-[#FF5232]/40 bg-[#FF5232]/15 text-[#FF6B4F]'
                    : 'border-white/12 bg-white/5 text-[#B4B4BE] hover:bg-white/10 hover:text-white'
                }`}
              >
                {savedIds.has(featured.id) ? (
                  <BookmarkCheck className="h-4 w-4" />
                ) : (
                  <Bookmark className="h-4 w-4" />
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Section Title */}
      <div className="flex items-baseline justify-between gap-4 border-b border-white/8 pb-3">
        <h2 className="font-display text-lg font-semibold text-white sm:text-xl">
          {query.trim() ? `Results for "${query.trim()}"` : activeGenreLabel}
        </h2>
        <span className="font-mono text-xs text-[#8E8E99] font-tabular">
          {tracks.length} {tracks.length === 1 ? 'track' : 'tracks'}
        </span>
      </div>

      {/* Loading Skeletons */}
      {isLoading ? (
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {Array.from({length: 8}).map((_, idx) => (
            <div key={idx} className="animate-pulse space-y-3">
              <div className="aspect-video w-full rounded-xl bg-[#18181E]" />
              <div className="h-4 w-4/5 rounded bg-[#18181E]" />
              <div className="h-3 w-3/5 rounded bg-[#141418]" />
            </div>
          ))}
        </div>
      ) : gridTracks.length === 0 && !featured ? (
        <div className="rounded-2xl border border-white/8 bg-[#141418] px-6 py-16 text-center">
          <p className="font-display text-lg font-medium text-white">No music tracks found</p>
          <p className="mt-1.5 text-sm text-[#9898A3]">
            Non-music content is automatically filtered out. Try searching by artist, song title, or genre.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-x-5 gap-y-7 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {gridTracks.map((track) => {
            const isCurrent = currentTrackId === track.id;
            const isTrackPlaying = isCurrent && isPlaying;
            const isSaved = savedIds.has(track.id);

            return (
              <article key={track.id} className="group flex flex-col">
                <button
                  type="button"
                  onClick={() => onPlayTrack(track, tracks)}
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

                <div className="mt-3 flex items-start justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => onPlayTrack(track, tracks)}
                    className="min-w-0 flex-1 text-left cursor-pointer"
                  >
                    <h3
                      className={`line-clamp-2 text-[15px] font-medium leading-snug transition-colors ${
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

                  <div className="-mr-1 flex shrink-0 items-center">
                    <button
                      type="button"
                      onClick={() => onAddToQueue(track)}
                      aria-label={`Add ${track.title} to queue`}
                      title="Add to queue"
                      className="flex h-10 w-10 items-center justify-center rounded-lg text-[#8E8E99] transition-colors hover:bg-white/6 hover:text-white cursor-pointer"
                    >
                      <ListPlus className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onToggleSaveOffline(track)}
                      aria-label={isSaved ? `Remove ${track.title} from library` : `Save ${track.title} offline`}
                      title={isSaved ? 'Saved in library' : 'Save to offline library'}
                      className={`flex h-10 w-10 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                        isSaved
                          ? 'text-[#FF6B4F] hover:bg-[#FF5232]/12'
                          : 'text-[#8E8E99] hover:bg-white/6 hover:text-white'
                      }`}
                    >
                      {isSaved ? (
                        <BookmarkCheck className="h-4 w-4" />
                      ) : (
                        <Bookmark className="h-4 w-4" />
                      )}
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
