import React, {useEffect, useState} from 'react';
import {
  Bookmark,
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  Headphones,
  Heart,
  Info,
  ListMusic,
  Lock,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Video,
  Volume2,
  VolumeX,
} from 'lucide-react';
import {PLAYBACK_MODE_META} from '../services/hybridPlaybackEngine';
import {formatDuration} from '../services/youtubeApi';
import type {PlaybackMode, RepeatMode, Track} from '../types/music';
import {TrackArtwork} from './TrackArtwork';

interface FullPlayerModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentTrack: Track | null;
  playbackMode: PlaybackMode;
  fallbackReason: string | null;
  isPlaying: boolean;
  currentTime: number;
  duration: number;
  shuffle: boolean;
  repeat: RepeatMode;
  volume: number;
  muted: boolean;
  audioOnlyMode: boolean;
  isSaved: boolean;
  isFavorite: boolean;
  mediaSessionSupported: boolean;
  queueCount: number;
  nextTrackTitle?: string;
  onTogglePlay: () => void;
  onPrev: () => void;
  onNext: () => void;
  onSeek: (seconds: number) => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
  onVolumeChange: (val: number) => void;
  onToggleMute: () => void;
  onToggleAudioOnly: () => void;
  onSwitchPlaybackMode: (mode: PlaybackMode) => void;
  onToggleSave: () => void;
  onToggleFavorite: () => void;
  onOpenQueue: () => void;
  videoSlotRef: React.RefObject<HTMLDivElement | null>;
}

export const FullPlayerModal: React.FC<FullPlayerModalProps> = ({
  isOpen,
  onClose,
  currentTrack,
  playbackMode,
  fallbackReason,
  isPlaying,
  currentTime,
  duration,
  shuffle,
  repeat,
  volume,
  muted,
  audioOnlyMode,
  isSaved,
  isFavorite,
  mediaSessionSupported,
  queueCount,
  nextTrackTitle,
  onTogglePlay,
  onPrev,
  onNext,
  onSeek,
  onToggleShuffle,
  onCycleRepeat,
  onVolumeChange,
  onToggleMute,
  onToggleAudioOnly,
  onSwitchPlaybackMode,
  onToggleSave,
  onToggleFavorite,
  onOpenQueue,
  videoSlotRef,
}) => {
  const [showBgInfo, setShowBgInfo] = useState(false);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.body.style.overflow = '';
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [isOpen, onClose]);

  if (!currentTrack) return null;

  const modeMeta = PLAYBACK_MODE_META[playbackMode];
  const isLocalAudioOnly = playbackMode === 'local-audio-queue' && !currentTrack.isVideo;
  const canShowVideoStage =
    !audioOnlyMode &&
    (playbackMode === 'youtube-embed' || (playbackMode === 'local-audio-queue' && Boolean(currentTrack.isVideo)));

  const backgroundStatusText =
    playbackMode === 'local-audio-queue'
      ? 'Local Audio Queue · Lock-Screen Ready'
      : playbackMode === 'demo-fallback'
        ? 'Demo Fallback Audio · Lock-Screen Ready'
        : mediaSessionSupported
          ? 'YouTube Embed · Media Session Active'
          : 'YouTube Embed Playback';

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col bg-[#0B0B0D] transition-all duration-200 ease-out ${
        isOpen ? 'pointer-events-auto translate-y-0 opacity-100' : 'pointer-events-none translate-y-6 opacity-0'
      }`}
      role="dialog"
      aria-modal="true"
      aria-hidden={!isOpen}
      aria-label="Full screen music player"
    >
      {/* Top Bar */}
      <header className="pt-safe mx-auto flex h-16 w-full max-w-5xl shrink-0 items-center justify-between gap-4 px-4 sm:px-6">
        <button
          type="button"
          onClick={onClose}
          aria-label="Minimize player"
          className="flex h-11 w-11 items-center justify-center rounded-xl text-[#B4B4BE] transition-colors hover:bg-white/6 hover:text-white cursor-pointer"
        >
          <ChevronDown className="h-6 w-6" />
        </button>

        <div className="min-w-0 text-center">
          <p className="text-[11px] font-medium text-[#9898A3]">Now Playing</p>
          <p className="truncate font-mono text-[11px] text-[#D4D4DC]">
            {modeMeta.label}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenQueue}
          aria-label="Open up next queue"
          className="inline-flex h-11 items-center gap-1.5 rounded-xl px-3 text-xs font-medium text-[#D4D4DC] transition-colors hover:bg-white/6 hover:text-white cursor-pointer"
        >
          <ListMusic className="h-4 w-4" />
          <span className="font-mono font-tabular">{queueCount}</span>
        </button>
      </header>

      {/* Main Scrollable Stage */}
      <div className="flex-1 overflow-y-auto px-4 pb-8 pt-2 sm:px-6">
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-6">
          {/* Audio/Video Mode Segmented Switch */}
          {!isLocalAudioOnly && (
            <div className="mx-auto flex items-center gap-1 rounded-xl bg-[#141418] p-1">
              <button
                type="button"
                onClick={() => audioOnlyMode && onToggleAudioOnly()}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-xs font-medium transition-colors cursor-pointer ${
                  !audioOnlyMode ? 'bg-[#24242C] text-white' : 'text-[#9898A3] hover:text-white'
                }`}
              >
                <Video className="h-3.5 w-3.5" />
                <span>Video</span>
              </button>
              <button
                type="button"
                onClick={() => !audioOnlyMode && onToggleAudioOnly()}
                className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-4 text-xs font-medium transition-colors cursor-pointer ${
                  audioOnlyMode ? 'bg-[#24242C] text-white' : 'text-[#9898A3] hover:text-white'
                }`}
              >
                <Headphones className="h-3.5 w-3.5" />
                <span>Audio View</span>
              </button>
            </div>
          )}

          {/* Media Stage */}
          <div className="relative mx-auto w-full overflow-hidden rounded-2xl border border-white/10 bg-[#141418] shadow-2xl">
            {/* Slot anchor where persistent YouTube/local video portal mounts */}
            <div
              ref={videoSlotRef}
              className={`aspect-video w-full ${canShowVideoStage ? 'block' : 'hidden'}`}
            />

            {/* Cover artwork shown in Audio View, demo preview, or local audio */}
            {!canShowVideoStage && (
              <div className="relative aspect-video w-full">
                <TrackArtwork track={currentTrack} aspectClass="h-full w-full" priority />
                <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-transparent" />
                <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between gap-4">
                  <span className="text-xs font-medium text-white/85">
                    {playbackMode === 'local-audio-queue'
                      ? 'Offline HTML5 Audio Stream'
                      : 'Demo Sample Audio (HTML5)'}
                  </span>
                  {isPlaying && (
                    <span className="inline-flex h-5 items-end gap-1" aria-hidden="true">
                      <span className="eq-bar-1 h-full w-1 rounded-full bg-[#FF5232]" />
                      <span className="eq-bar-2 h-full w-1 rounded-full bg-[#FF5232]" />
                      <span className="eq-bar-3 h-full w-1 rounded-full bg-[#FF5232]" />
                      <span className="eq-bar-1 h-3/4 w-1 rounded-full bg-[#FF5232]" />
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Track Title & Metadata */}
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <h2 className="font-display text-2xl font-semibold leading-tight text-white [text-wrap:balance] sm:text-3xl">
                {currentTrack.title}
              </h2>
              <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-[#9898A3]">
                <span className="font-medium text-[#D4D4DC]">{currentTrack.artist}</span>
                <span aria-hidden="true">·</span>
                <span>{currentTrack.viewsLabel}</span>
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={onToggleFavorite}
                aria-label={isFavorite ? 'Remove from favorites' : 'Add to favorites'}
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                  isFavorite
                    ? 'border-[#FF5232]/40 bg-[#FF5232]/15 text-[#FF5232]'
                    : 'border-white/12 bg-[#141418] text-[#B4B4BE] hover:text-white'
                }`}
              >
                <Heart className={`h-5 w-5 ${isFavorite ? 'fill-current' : ''}`} />
              </button>
              <button
                type="button"
                onClick={onToggleSave}
                aria-label={isSaved ? 'Remove from offline library' : 'Save to offline library'}
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border transition-colors cursor-pointer ${
                  isSaved
                    ? 'border-[#FF5232]/40 bg-[#FF5232]/15 text-[#FF6B4F]'
                    : 'border-white/12 bg-[#141418] text-[#B4B4BE] hover:text-white'
                }`}
              >
                {isSaved ? <BookmarkCheck className="h-5 w-5" /> : <Bookmark className="h-5 w-5" />}
              </button>
            </div>
          </div>

          {/* Scrub Bar */}
          <div className="space-y-2">
            <input
              type="range"
              min={0}
              max={duration > 0 ? duration : 100}
              step={0.5}
              value={Math.min(currentTime, duration > 0 ? duration : 100)}
              onChange={(e) => onSeek(Number(e.target.value))}
              aria-label="Seek track position"
              className="studio-range w-full"
            />
            <div className="flex items-center justify-between font-mono text-xs text-[#9898A3] font-tabular">
              <span>{formatDuration(currentTime)}</span>
              <span>{formatDuration(duration)}</span>
            </div>
          </div>

          {/* Primary Transport Controls */}
          <div className="flex items-center justify-between gap-2 sm:justify-center sm:gap-6">
            <button
              type="button"
              onClick={onToggleShuffle}
              aria-label={shuffle ? 'Disable shuffle' : 'Enable shuffle'}
              aria-pressed={shuffle}
              className={`flex h-12 w-12 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                shuffle ? 'bg-[#FF5232]/15 text-[#FF6B4F]' : 'text-[#9898A3] hover:bg-white/6 hover:text-white'
              }`}
            >
              <Shuffle className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={onPrev}
              aria-label="Previous track"
              className="flex h-12 w-12 items-center justify-center rounded-xl text-white transition-colors hover:bg-white/8 cursor-pointer"
            >
              <SkipBack className="h-6 w-6 fill-current" />
            </button>
            <button
              type="button"
              onClick={onTogglePlay}
              aria-label={isPlaying ? 'Pause' : 'Play'}
              className="flex h-16 w-16 items-center justify-center rounded-full bg-[#FF5232] text-white shadow-xl transition-transform hover:bg-[#FF6B4F] active:scale-95 cursor-pointer"
            >
              {isPlaying ? (
                <Pause className="h-7 w-7 fill-current" />
              ) : (
                <Play className="ml-1 h-7 w-7 fill-current" />
              )}
            </button>
            <button
              type="button"
              onClick={onNext}
              aria-label="Next track"
              className="flex h-12 w-12 items-center justify-center rounded-xl text-white transition-colors hover:bg-white/8 cursor-pointer"
            >
              <SkipForward className="h-6 w-6 fill-current" />
            </button>
            <button
              type="button"
              onClick={onCycleRepeat}
              aria-label={`Repeat mode: ${repeat}`}
              className={`flex h-12 w-12 items-center justify-center rounded-xl transition-colors cursor-pointer ${
                repeat !== 'off' ? 'bg-[#FF5232]/15 text-[#FF6B4F]' : 'text-[#9898A3] hover:bg-white/6 hover:text-white'
              }`}
            >
              {repeat === 'one' ? <Repeat1 className="h-5 w-5" /> : <Repeat className="h-5 w-5" />}
            </button>
          </div>

          {/* Volume (Desktop/Tablet) & Up Next Hint */}
          <div className="flex flex-col gap-4 border-t border-white/8 pt-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={onToggleMute}
                aria-label={muted || volume === 0 ? 'Unmute' : 'Mute'}
                className="flex h-10 w-10 items-center justify-center rounded-lg text-[#9898A3] hover:bg-white/6 hover:text-white cursor-pointer"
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
                className="studio-range w-32"
              />
            </div>
            {nextTrackTitle && (
              <button
                type="button"
                onClick={onOpenQueue}
                className="truncate text-left text-xs text-[#9898A3] transition-colors hover:text-white sm:text-right cursor-pointer"
              >
                Up next: <span className="text-[#D4D4DC]">{nextTrackTitle}</span>
              </button>
            )}
          </div>

          {/* Background / Lock-Screen Mode Status & Collapsible Info Drawer */}
          <div className="rounded-2xl border border-white/8 bg-[#141418]">
            <button
              type="button"
              onClick={() => setShowBgInfo((prev) => !prev)}
              aria-expanded={showBgInfo}
              className="flex min-h-[48px] w-full items-center justify-between gap-3 px-4 py-3 text-left cursor-pointer"
            >
              <div className="flex min-w-0 items-center gap-2.5">
                <Lock className="h-4 w-4 shrink-0 text-[#FF6B4F]" />
                <span className="truncate text-xs font-medium text-[#F4F4F6] sm:text-sm">
                  {backgroundStatusText}
                </span>
              </div>
              <span className="flex shrink-0 items-center gap-1 text-xs text-[#9898A3]">
                <Info className="h-3.5 w-3.5" />
                {showBgInfo ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
              </span>
            </button>

            {showBgInfo && (
              <div className="space-y-3 border-t border-white/8 px-4 py-3.5 text-xs leading-relaxed text-[#B4B4BE]">
                {fallbackReason && (
                  <p className="text-[#FF8A75]">
                    {fallbackReason}
                  </p>
                )}
                <p>
                  <strong className="text-white">Hybrid Playback Modes:</strong> Switch seamlessly between <span className="text-[#F4F4F6]">youtube-embed</span> (live video feed), <span className="text-[#F4F4F6]">local-audio-queue</span> (IndexedDB offline HTML5 audio/MP4), and <span className="text-[#F4F4F6]">demo-fallback</span> (preloaded HTML5 sample audio for instant lock-screen testing).
                </p>
                <p>
                  <strong className="text-white">Mobile background behavior:</strong> Mobile browsers may suspend YouTube IFrame embeds when the screen locks. Both <code className="font-mono text-[#D4D4DC]">local-audio-queue</code> and <code className="font-mono text-[#D4D4DC]">demo-fallback</code> play through a real HTML5 <code className="font-mono text-[#D4D4DC]">&lt;audio&gt;</code> element wired to <code className="font-mono text-[#D4D4DC]">navigator.mediaSession</code> (<code className="font-mono text-[#D4D4DC]">play</code>, <code className="font-mono text-[#D4D4DC]">pause</code>, <code className="font-mono text-[#D4D4DC]">nexttrack</code>, <code className="font-mono text-[#D4D4DC]">previoustrack</code>).
                </p>

                <div className="flex flex-wrap items-center gap-2 pt-1">
                  {currentTrack.source === 'youtube' && (
                    <button
                      type="button"
                      onClick={() => onSwitchPlaybackMode(playbackMode === 'demo-fallback' ? 'youtube-embed' : 'demo-fallback')}
                      className="inline-flex min-h-[36px] items-center rounded-lg border border-white/12 bg-white/6 px-3 text-xs font-medium text-white transition-colors hover:bg-white/12 cursor-pointer"
                    >
                      {playbackMode === 'demo-fallback' ? 'Return to YouTube Embed' : 'Test Demo Fallback Audio'}
                    </button>
                  )}
                  {currentTrack.youtubeId && (
                    <a
                      href={`https://www.youtube.com/watch?v=${encodeURIComponent(currentTrack.youtubeId)}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-white/12 bg-white/6 px-3 text-xs font-medium text-[#D4D4DC] transition-colors hover:bg-white/12 hover:text-white"
                    >
                      <span>Open on YouTube</span>
                      <ExternalLink className="h-3.5 w-3.5" />
                    </a>
                  )}
                  {currentTrack.source === 'local' && (
                    <button
                      type="button"
                      onClick={() => onSwitchPlaybackMode(playbackMode === 'demo-fallback' ? 'local-audio-queue' : 'demo-fallback')}
                      className="inline-flex min-h-[36px] items-center rounded-lg border border-white/12 bg-white/6 px-3 text-xs font-medium text-white transition-colors hover:bg-white/12 cursor-pointer"
                    >
                      {playbackMode === 'demo-fallback' ? 'Return to Direct Audio' : 'Switch to Demo Audio'}
                    </button>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
