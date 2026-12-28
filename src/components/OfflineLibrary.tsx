import React, {useRef, useState} from 'react';
import {
  FileAudio,
  HardDrive,
  ListPlus,
  Paperclip,
  Play,
  Plus,
  Trash2,
  Upload,
} from 'lucide-react';
import {formatBytes} from '../services/offlineDb';
import type {OfflineTrackRecord, Track} from '../types/music';
import {PWAInstallButton} from './PWAInstallButton';
import {TrackArtwork} from './TrackArtwork';

interface OfflineLibraryProps {
  records: OfflineTrackRecord[];
  currentTrackId: string | null;
  isPlaying: boolean;
  onImportNewFiles: (files: FileList) => Promise<void>;
  onAttachFileToRecord: (trackId: string, file: File) => Promise<void>;
  onPlayTrack: (track: Track, list: Track[]) => void;
  onQueueAll: (tracks: Track[]) => void;
  onDeleteRecord: (trackId: string) => Promise<void>;
}

export const OfflineLibrary: React.FC<OfflineLibraryProps> = ({
  records,
  currentTrackId,
  isPlaying,
  onImportNewFiles,
  onAttachFileToRecord,
  onPlayTrack,
  onQueueAll,
  onDeleteRecord,
}) => {
  const newFileInputRef = useRef<HTMLInputElement>(null);
  const attachInputRef = useRef<HTMLInputElement>(null);
  const [attachTargetId, setAttachTargetId] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);

  const totalBytes = records.reduce((sum, r) => sum + (r.fileSizeBytes || 0), 0);
  const localMediaCount = records.filter((r) => Boolean(r.blob)).length;
  const tracks = records.map((r) => r.track);

  const handleImportChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;
    setIsImporting(true);
    try {
      await onImportNewFiles(files);
    } finally {
      setIsImporting(false);
      e.target.value = '';
    }
  };

  const handleAttachChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || !attachTargetId) return;
    await onAttachFileToRecord(attachTargetId, file);
    setAttachTargetId(null);
    e.target.value = '';
  };

  return (
    <section aria-label="Offline and saved library" className="space-y-6">
      {/* Hidden File Pickers */}
      <input
        ref={newFileInputRef}
        type="file"
        accept="audio/*,video/mp4,.mp3,.m4a,.wav,.ogg,.flac,.mp4"
        multiple
        onChange={(e) => void handleImportChange(e)}
        className="hidden"
      />
      <input
        ref={attachInputRef}
        type="file"
        accept="audio/*,video/mp4,.mp3,.m4a,.wav,.ogg,.flac,.mp4"
        onChange={(e) => void handleAttachChange(e)}
        className="hidden"
      />

      {/* Header Row */}
      <div className="flex flex-col gap-4 rounded-2xl border border-white/8 bg-[#141418] p-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-1.5">
          <h1 className="font-display text-2xl font-semibold text-white">
            Offline Library
          </h1>
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-[#9898A3]">
            <span className="font-tabular">{records.length} saved</span>
            <span aria-hidden="true">·</span>
            <span className="font-tabular">{localMediaCount} offline-ready files</span>
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 font-mono font-tabular">
              <HardDrive className="h-3.5 w-3.5" />
              {formatBytes(totalBytes)} in IndexedDB
            </span>
          </div>
          <p className="max-w-xl pt-1 text-xs leading-relaxed text-[#8E8E99]">
            Import MP3, M4A, WAV, or MP4 files from your device or attach local media to saved tracks for uninterrupted offline and lock-screen playback.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          {tracks.length > 0 && (
            <button
              type="button"
              onClick={() => onQueueAll(tracks)}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-white/12 bg-white/5 px-4 text-sm font-medium text-[#F4F4F6] transition-colors hover:bg-white/10 whitespace-nowrap cursor-pointer"
            >
              <ListPlus className="h-4 w-4" />
              <span>Queue All</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => newFileInputRef.current?.click()}
            disabled={isImporting}
            className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#FF5232] px-4 text-sm font-medium text-white transition-colors hover:bg-[#FF6B4F] disabled:opacity-60 whitespace-nowrap cursor-pointer"
          >
            <Upload className="h-4 w-4" />
            <span>{isImporting ? 'Importing...' : 'Import Audio / MP4'}</span>
          </button>
        </div>
      </div>

      {/* Empty State or List */}
      {records.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-white/8 bg-[#141418] px-6 py-16 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-white/5 text-[#FF6B4F]">
            <FileAudio className="h-7 w-7" />
          </div>
          <h2 className="mt-4 font-display text-lg font-medium text-white">No saved tracks yet</h2>
          <p className="mt-1.5 max-w-sm text-sm leading-relaxed text-[#9898A3]">
            Bookmark tracks from Discover or import local audio/video files straight into your browser&apos;s IndexedDB storage.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => newFileInputRef.current?.click()}
              className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#FF5232] px-5 text-sm font-medium text-white transition-colors hover:bg-[#FF6B4F] cursor-pointer"
            >
              <Plus className="h-4 w-4" />
              <span>Import First File</span>
            </button>
            <PWAInstallButton />
          </div>
        </div>
      ) : (
        <ul className="divide-y divide-white/8 rounded-2xl border border-white/8 bg-[#141418]">
          {records.map((rec) => {
            const isCurrent = currentTrackId === rec.id;
            const hasBlob = Boolean(rec.blob);

            return (
              <li
                key={rec.id}
                className="flex flex-col gap-3 p-4 transition-colors hover:bg-white/[0.02] sm:flex-row sm:items-center sm:justify-between"
              >
                <button
                  type="button"
                  onClick={() => onPlayTrack(rec.track, tracks)}
                  className="group flex min-w-0 flex-1 items-center gap-3.5 text-left cursor-pointer"
                >
                  <div className="relative shrink-0 overflow-hidden rounded-lg">
                    <TrackArtwork track={rec.track} aspectClass="h-14 w-24" />
                    <div
                      className={`absolute inset-0 flex items-center justify-center bg-black/45 transition-opacity ${
                        isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
                      }`}
                    >
                      {isCurrent && isPlaying ? (
                        <span className="inline-flex h-4 items-end gap-[2px]" aria-hidden="true">
                          <span className="eq-bar-1 h-full w-[3px] rounded-full bg-[#FF5232]" />
                          <span className="eq-bar-2 h-full w-[3px] rounded-full bg-[#FF5232]" />
                          <span className="eq-bar-3 h-full w-[3px] rounded-full bg-[#FF5232]" />
                        </span>
                      ) : (
                        <Play className="ml-0.5 h-5 w-5 fill-white text-white" />
                      )}
                    </div>
                  </div>
                  <div className="min-w-0 flex-1">
                    <p
                      className={`truncate text-[15px] font-medium ${
                        isCurrent ? 'text-[#FF6B4F]' : 'text-white'
                      }`}
                    >
                      {rec.track.title}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#9898A3]">
                      <span className="truncate">{rec.track.artist}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono font-tabular">{rec.track.durationLabel}</span>
                      <span aria-hidden="true">·</span>
                      <span className={hasBlob ? 'text-emerald-400' : 'text-[#8E8E99]'}>
                        {hasBlob ? `Offline file (${formatBytes(rec.fileSizeBytes)})` : 'Metadata only'}
                      </span>
                    </div>
                  </div>
                </button>

                <div className="flex shrink-0 items-center justify-end gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      setAttachTargetId(rec.id);
                      attachInputRef.current?.click();
                    }}
                    className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-white/10 bg-white/5 px-3 text-xs font-medium text-[#D4D4DC] transition-colors hover:bg-white/10 whitespace-nowrap cursor-pointer"
                  >
                    <Paperclip className="h-3.5 w-3.5" />
                    <span>{hasBlob ? 'Replace File' : 'Attach File'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => void onDeleteRecord(rec.id)}
                    aria-label={`Delete ${rec.track.title} from offline library`}
                    className="flex h-10 w-10 items-center justify-center rounded-lg border border-white/10 text-[#9898A3] transition-colors hover:bg-red-500/12 hover:text-red-300 cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
};
