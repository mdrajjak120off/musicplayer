import React from 'react';
import {
  ArrowDown,
  ArrowUp,
  ListMusic,
  Play,
  Shuffle,
  Trash2,
  X,
} from 'lucide-react';
import type {RepeatMode, Track} from '../types/music';
import {TrackArtwork} from './TrackArtwork';

interface QueueContentProps {
  queue: Track[];
  currentTrackId: string | null;
  isPlaying: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  onPlayTrack: (track: Track) => void;
  onMoveTrack: (fromIndex: number, toIndex: number) => void;
  onRemoveTrack: (index: number) => void;
  onClearQueue: () => void;
  onToggleShuffle: () => void;
  onCycleRepeat: () => void;
}

export const QueueContent: React.FC<QueueContentProps> = ({
  queue,
  currentTrackId,
  isPlaying,
  shuffle,
  repeat,
  onPlayTrack,
  onMoveTrack,
  onRemoveTrack,
  onClearQueue,
  onToggleShuffle,
  onCycleRepeat,
}) => {
  const currentIndex = queue.findIndex((t) => t.id === currentTrackId);
  const repeatLabel = repeat === 'off' ? 'Repeat off' : repeat === 'one' ? 'Repeat one' : 'Repeat all';

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/8 pb-3">
        <div className="flex items-center gap-2 text-xs text-[#9898A3]">
          <span className="font-mono font-tabular text-[#D4D4DC]">{queue.length}</span>
          <span>{queue.length === 1 ? 'track' : 'tracks'}</span>
          <span aria-hidden="true">·</span>
          <span>Auto-next enabled</span>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleShuffle}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors cursor-pointer ${
              shuffle ? 'bg-[#FF5232]/15 text-[#FF6B4F]' : 'bg-white/6 text-[#B4B4BE] hover:text-white'
            }`}
          >
            <Shuffle className="h-3.5 w-3.5" />
            <span>Shuffle</span>
          </button>
          <button
            type="button"
            onClick={onCycleRepeat}
            className={`inline-flex min-h-[38px] items-center gap-1.5 rounded-lg px-3 text-xs font-medium transition-colors cursor-pointer ${
              repeat !== 'off' ? 'bg-[#FF5232]/15 text-[#FF6B4F]' : 'bg-white/6 text-[#B4B4BE] hover:text-white'
            }`}
          >
            <span>{repeatLabel}</span>
          </button>
          {queue.length > 0 && (
            <button
              type="button"
              onClick={onClearQueue}
              aria-label="Clear queue"
              className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-white/6 px-3 text-xs font-medium text-[#9898A3] transition-colors hover:bg-red-500/15 hover:text-red-300 cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span className="hidden sm:inline">Clear</span>
            </button>
          )}
        </div>
      </div>

      {queue.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-white/8 bg-[#141418] px-6 py-16 text-center">
          <ListMusic className="h-8 w-8 text-[#6E6E78]" />
          <p className="mt-3 font-display text-base font-medium text-white">Your queue is empty</p>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#9898A3]">
            Play any track from Discover or your Offline Library to start continuous Up Next playback.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-white/6">
          {queue.map((track, idx) => {
            const isCurrent = idx === currentIndex;
            const isPast = currentIndex >= 0 && idx < currentIndex;

            return (
              <li
                key={`${track.id}-${idx}`}
                className={`flex items-center gap-3 py-2.5 transition-opacity ${
                  isPast ? 'opacity-65 hover:opacity-100' : ''
                }`}
              >
                <button
                  type="button"
                  onClick={() => onPlayTrack(track)}
                  className="group flex min-w-0 flex-1 items-center gap-3 text-left cursor-pointer"
                >
                  <div className="relative shrink-0 overflow-hidden rounded-lg">
                    <TrackArtwork track={track} aspectClass="h-11 w-16" />
                    <div
                      className={`absolute inset-0 flex items-center justify-center bg-black/45 transition-opacity ${
                        isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      {isCurrent && isPlaying ? (
                        <span className="inline-flex h-3 items-end gap-[2px]" aria-hidden="true">
                          <span className="eq-bar-1 h-full w-[2px] rounded-full bg-[#FF5232]" />
                          <span className="eq-bar-2 h-full w-[2px] rounded-full bg-[#FF5232]" />
                          <span className="eq-bar-3 h-full w-[2px] rounded-full bg-[#FF5232]" />
                        </span>
                      ) : (
                        <Play className="ml-0.5 h-3.5 w-3.5 fill-white text-white" />
                      )}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-sm font-medium ${
                        isCurrent ? 'text-[#FF6B4F]' : 'text-[#F4F4F6]'
                      }`}
                    >
                      {track.title}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-[#9898A3]">
                      {track.artist} · <span className="font-mono font-tabular">{track.durationLabel}</span>
                    </p>
                  </div>
                </button>

                <div className="flex shrink-0 items-center">
                  <button
                    type="button"
                    disabled={idx === 0}
                    onClick={() => onMoveTrack(idx, idx - 1)}
                    aria-label={`Move ${track.title} up`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[#8E8E99] transition-colors hover:bg-white/6 hover:text-white disabled:opacity-25 cursor-pointer"
                  >
                    <ArrowUp className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    disabled={idx === queue.length - 1}
                    onClick={() => onMoveTrack(idx, idx + 1)}
                    aria-label={`Move ${track.title} down`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[#8E8E99] transition-colors hover:bg-white/6 hover:text-white disabled:opacity-25 cursor-pointer"
                  >
                    <ArrowDown className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveTrack(idx)}
                    aria-label={`Remove ${track.title} from queue`}
                    className="flex h-9 w-9 items-center justify-center rounded-lg text-[#8E8E99] transition-colors hover:bg-red-500/12 hover:text-red-300 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
};

interface QueueDrawerProps extends QueueContentProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QueueDrawer: React.FC<QueueDrawerProps> = ({
  isOpen,
  onClose,
  ...contentProps
}) => {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-[60] flex justify-end bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Up Next queue drawer"
      onClick={onClose}
    >
      <aside
        className="flex h-full w-full max-w-md flex-col border-l border-white/10 bg-[#121216] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="pt-safe flex h-16 shrink-0 items-center justify-between border-b border-white/8 px-5">
          <h2 className="font-display text-lg font-semibold text-white">Up Next</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close queue drawer"
            className="flex h-10 w-10 items-center justify-center rounded-xl text-[#9898A3] transition-colors hover:bg-white/6 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-5 pb-20">
          <QueueContent {...contentProps} />
        </div>
      </aside>
    </div>
  );
};
