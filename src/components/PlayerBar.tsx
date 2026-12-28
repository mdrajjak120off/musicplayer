import React from 'react';
import {
  Bookmark,
  BookmarkCheck,
  ChevronUp,
  Heart,
  ListMusic,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {PLAYBACK_MODE_META} from '../services/hybridPlaybackEngine';
import {formatDuration} from '../services/youtubeApi';
import type {PlaybackMode, RepeatMode, Track} from '../types/music';
import {TrackArtwork} from './TrackArtwork';

interface PlayerBarProps {
  currentTrack: Track | null;
  playbackMode: PlaybackMode;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number;
  muted: boolean;
  queueCount: number;
  isSaved: boolean;
  isFavorite: boolean;
  mediaSessionActive: boolean;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (seconds: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onToggleSave: () => void;
  onToggleFavorite: () => void;
  onOpenQueue: () => void;
  onOpenFullPlayer: () => void;
}

export const PlayerBar: React.FC<PlayerBarProps> = ({
  currentTrack,
  playbackMode,
  isPlaying,
  currentTime,
  duration,
  shuffle,
  repeat,
  volume,
  muted,
  queueCount,
  isSaved,
  isFavorite,
  mediaSessionActive,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onToggleShuffle,
  onCycleRepeat,
  onVolumeChange,
  onToggleMute,
  onToggleSave,
  onToggleFavorite,
  onOpenQueue,
  onOpenFullPlayer,
}) => {
  if (!currentTrack) return null;

  const progressPct = duration > 0 ? Math.min(100, Math.max(0, (currentTime / duration) * 100)) : 0;

  return (
    <div
      className="fixed bottom-14 left-0 right-0 z-40 border-t border-white/10 bg-[#121216]/95 backdrop-blur-xl md:bottom-0"
      role="region"
      aria-label="Audio and video player controls"
    >
      {/* Interactive top hairline progress bar */}
      <div className="relative h-1 w-full bg-white/8">
        <div
          className="h-full bg-[#FF5232] transition-[width] duration-150 ease-linear"
          style={{width: `${progressPct}%`}}
        />
        <input
          type="range"
          min={0}
          max={duration > 0 ? duration : 100}
          step={0.5}
          value={Math.min(currentTime, duration > 0 ? duration : 100)}
          onChange={(e) => onSeek(Number(e.target.value))}
          aria-label="Seek playback position"
          className="absolute inset-x-0 -top-2 h-5 w-full cursor-pointer opacity-0"
        />
      </div>

      {/* Mobile Compact Mini-Player */}
      <div className="flex h-[58px] items-center justify-between gap-2 px-3 md:hidden">
        <button
          type="button"
          onClick={onOpenFullPlayer}
          className="flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
          aria-label="Expand full player"
        >
          <TrackArtwork
            track={currentTrack}
            aspectClass="h-10 w-10 shrink-0 rounded-lg"
          />
          <div className="min-w-0 flex-1">
            <p className="truncate text-[13px] font-medium leading-tight text-white">
              {currentTrack.title}
            </p>
            <p className="mt-0.5 truncate text-[11px] text-[#9898A3]">
              {currentTrack.artist}
              {mediaSessionActive ? ' · Lock-screen ready' : ''}
            </p>
          </div>
        </button>

        <div className="flex shrink-0 items-center">
          <button
            type="button"
            onClick={onTogglePlay}
            aria-label={isPlaying ? 'Pause' : 'Play'}
            className="flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors hover:bg-white/8 cursor-pointer"
          >
            {isPlaying ? <Pause className="h-5 w-5 fill-current" /> : <Play className="ml-0.5 h-5 w-5 fill-current" />}
          </button>
          <button
            type="button"
            onClick={onNext}
            aria-label="Next track"
            className="flex h-11 w-11 items-center justify-center rounded-full text-[#D4D4DC] transition-colors hover:bg-white/8 hover:text-white cursor-pointer"
          >
            <SkipForward className="h-5 w-5" />
          </button>
          <button
            type="button"
            onClick={onOpenFullPlayer}
            aria-label="Open full screen player"
            className="flex h-11 w-10 items-center justify-center rounded-full text-[#9898A3] hover:text-white cursor-pointer"
          >
            <ChevronUp className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Desktop Studio Player Dock */}
      <div className="mx-auto hidden h-[74px] max-w-[1440px] items-center justify-between gap-6 px-6 md:flex">
        {/* Left: Track Info */}
        <div className="flex min-w-0 flex-1 items-center gap-3.5 lg:max-w-[340px]">
          <button
            type="button"
            onClick={onOpenFullPlayer}
            className="group relative shrink-0 overflow-hidden rounded-lg cursor-pointer"
            aria-label="Open full player"
          >
            <TrackArtwork track={currentTrack} aspectClass="h-12 w-16" />
          </button>
          <div className="min-w-0 flex-1">
            <button
              type="button"
              onClick={onOpenFullPlayer}
              className="block max-w-full truncate text-left text-sm font-medium text-white transition-colors hover:text-[#FF6B4F] cursor-pointer"
            >
              {currentTrack.title}
            </button>
            <div className="mt-0.5 flex items-center gap-1.5 text-xs text-[#9898A3]">
              <span className="truncate">{currentTrack.artist}</span>
              <span aria-hidden="true">·</span>
              <span className="shrink-0 whitespace-nowrap font-mono text-[11px] font-tabular">
                {PLAYBACK_MODE_META[playbackMode].label}
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={onToggleFavorite}
            aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer ${
              isFavorite ? 'text-[#FF5232] hover:bg-[#FF5232]/12' : 'text-[#8E8E99] hover:bg-white/6 hover:text-white'
            }`}
          >
            <Heart className={`h-4 w-4 ${isFavorite ? 'fill-current' : ''}`} />
          </button>
          <button
            type="button"
            onClick={onToggleSave}
            aria-label={isSaved ? 'Remove from offline library' : 'Save to offline library'}
            className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-lg transition-colors cursor-pointer ${
              isSaved ? 'text-[#FF6B4F] hover:bg-[#FF5232]/12' : 'text-[#8E8E99] hover:bg-white/6 hover:text-white'
            }`}
          >
            {isSaved ? <BookmarkCheck className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
          </button>
        </div>

        {/* Center: Transport & Timecodes */}
        <div className="flex flex-col items-center gap-1">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
              aria-pressed={shuffle}
              className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                shuffle ? 'text-[#FF6B4F] bg-[#FF5232]/12' : 'text-[#9898A3] hover:bg-white/6 hover:text-white'
              }`}
            >
              <Shuffle className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous track"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-[#D4D4DC] transition-colors hover:bg-white/6 hover:text-white cursor-pointer"
            >
              <SkipBack className="h-4 w-4 fill-current" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="flex h-10 w-10 items-center justify-center rounded-full bg-[#FF5232] text-white transition-transform hover:bg-[#FF6B4F] active:scale-95 cursor-pointer"
            >
              {isPlaying ? <Pause className="h-4 w-4 fill-current" /> : <Play className="ml-0.5 h-4 w-4 fill-current" />}
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label="Next track"
              className="flex h-10 w-10 items-center justify-center rounded-lg text-[#D4D4DC] transition-colors hover:bg-white/6 hover:text-white cursor-pointer"
            >
              <SkipForward className="h-4 w-4 fill-current" />
            </button>
            <button
              type="button"
              onClick={onCycleRepeat}
              aria-label={`Repeat mode: ${repeat}`}
              className={`flex h-9 w-9 items-center justify-center rounded-lg transition-colors cursor-pointer ${
                repeat !== 'off' ? 'text-[#FF6B4F] bg-[#FF5232]/12' : 'text-[#9898A3] hover:bg-white/6 hover:text-white'
              }`}
            >
              {repeat === 'one' ? <Repeat1 className="h-4 w-4" /> : <Repeat className="h-4 w-4" />}
            </button>
          </div>
          <div className="flex items-center gap-2 font-mono text-[11px] text-[#8E8E99] font-tabular">
            <span>{formatDuration(currentTime)}</span>
            <span aria-hidden="true">/</span>
            <span>{formatDuration(duration)}</span>
            {mediaSessionActive && (
              <>
                <span aria-hidden="true">·</span>
                <span className="font-sans text-[11px] text-[#9898A3]">Media Session On</span>
              </>
            )}
          </div>
        </div>

        {/* Right: Volume, Queue & Fullscreen */}
        <div className="flex flex-1 items-center justify-end gap-2 lg:max-w-[340px]">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted || volume === 0 ? 'Unmute' : 'Mute'}
            className="flex h-9 w-9 items-center justify-center rounded-lg text-[#9898A3] transition-colors hover:bg-white/6 hover:text-white cursor-pointer"
          >
            {muted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
          <input
            type="range"
            min={0}
            max={1}
            step={0.02}
            value={muted ? 0 : volume}
            onChange={(e) => onVolumeChange(Number(e.target.value))}
            aria-label="Volume"
            className="studio-range hidden w-24 lg:block"
          />
          <button
            type="button"
            onClick={onOpenQueue}
            aria-label={`Open queue (${queueCount} tracks)`}
            className="inline-flex h-10 items-center gap-1.5 rounded-lg px-2.5 text-xs font-medium text-[#B4B4BE] transition-colors hover:bg-white/6 hover:text-white cursor-pointer"
          >
            <ListMusic className="h-4 w-4" />
            <span className="font-mono font-tabular">{queueCount}</span>
          </button>
          <button
            type="button"
            onClick={onOpenFullPlayer}
            aria-label="Expand full player"
            className="flex h-10 w-10 items-center justify-center rounded-lg text-[#9898A3] transition-colors hover:bg-white/6 hover:text-white cursor-pointer"
          >
            <ChevronUp className="h-4 w-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
