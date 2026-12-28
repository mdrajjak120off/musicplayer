import React, {useEffect, useState} from 'react';
import {RotateCcw, Shield, X} from 'lucide-react';
import {DEFAULT_CHANNEL_LISTS, REGION_OPTIONS} from '../data/mockCatalog';
import {DEFAULT_ADMIN_PICKS_URL} from '../services/adminPicks';
import type {ChannelLists} from '../types/music';
import {PWAInstallButton} from './PWAInstallButton';

interface SettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  regionCode: string;
  onRegionChange: (code: string) => void;
  channelLists: ChannelLists;
  onSaveChannelLists: (lists: ChannelLists) => void;
  adminPicksUrl: string;
  onSaveAdminPicksUrl: (url: string) => void;
}

function listToText(items: string[]): string {
  return items.join('\n');
}

function textToList(raw: string): string[] {
  return Array.from(
    new Set(
      raw
        .split(/[\n,]+/)
        .map((s) => s.trim())
        .filter(Boolean),
    ),
  );
}

export const SettingsModal: React.FC<SettingsModalProps> = ({
  isOpen,
  onClose,
  regionCode,
  onRegionChange,
  channelLists,
  onSaveChannelLists,
  adminPicksUrl,
  onSaveAdminPicksUrl,
}) => {
  const [section, setSection] = useState<'general' | 'channels'>('general');
  const [draftAdminUrl, setDraftAdminUrl] = useState(adminPicksUrl);
  const [draftNewSongs, setDraftNewSongs] = useState(listToText(channelLists.newSongs));
  const [draftBangla, setDraftBangla] = useState(listToText(channelLists.bangla));
  const [draftHindi, setDraftHindi] = useState(listToText(channelLists.hindi));
  const [draftEnglish, setDraftEnglish] = useState(listToText(channelLists.english));

  useEffect(() => {
    if (isOpen) {
      setDraftAdminUrl(adminPicksUrl);
      setDraftNewSongs(listToText(channelLists.newSongs));
      setDraftBangla(listToText(channelLists.bangla));
      setDraftHindi(listToText(channelLists.hindi));
      setDraftEnglish(listToText(channelLists.english));
    }
  }, [isOpen, adminPicksUrl, channelLists]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleResetChannels = () => {
    setDraftNewSongs(listToText(DEFAULT_CHANNEL_LISTS.newSongs));
    setDraftBangla(listToText(DEFAULT_CHANNEL_LISTS.bangla));
    setDraftHindi(listToText(DEFAULT_CHANNEL_LISTS.hindi));
    setDraftEnglish(listToText(DEFAULT_CHANNEL_LISTS.english));
  };

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    onSaveAdminPicksUrl(draftAdminUrl.trim());
    onSaveChannelLists({
      newSongs: textToList(draftNewSongs).length > 0 ? textToList(draftNewSongs) : DEFAULT_CHANNEL_LISTS.newSongs,
      bangla: textToList(draftBangla).length > 0 ? textToList(draftBangla) : DEFAULT_CHANNEL_LISTS.bangla,
      hindi: textToList(draftHindi).length > 0 ? textToList(draftHindi) : DEFAULT_CHANNEL_LISTS.hindi,
      english: textToList(draftEnglish).length > 0 ? textToList(draftEnglish) : DEFAULT_CHANNEL_LISTS.english,
    });
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-[65] flex items-end justify-center bg-black/75 p-0 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="settings-modal-title"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-lg flex-col rounded-t-3xl border border-white/10 bg-[#141418] shadow-2xl sm:rounded-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mt-3 h-1.5 w-10 shrink-0 rounded-full bg-white/15 sm:hidden" />

        <div className="flex shrink-0 items-start justify-between gap-4 border-b border-white/8 px-6 py-4">
          <div>
            <h2 id="settings-modal-title" className="font-display text-xl font-semibold text-white">
              Preferences
            </h2>
            <p className="mt-0.5 text-xs text-[#9898A3]">Region, curated feed, and official channels</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close settings"
            className="-mr-2 flex h-11 w-11 items-center justify-center rounded-xl text-[#9898A3] transition-colors hover:bg-white/6 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="shrink-0 px-6 pt-4">
          <div className="grid grid-cols-2 gap-1 rounded-xl bg-[#0E0E12] p-1">
            <button
              type="button"
              onClick={() => setSection('general')}
              className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                section === 'general' ? 'bg-[#24242C] text-white' : 'text-[#9898A3] hover:text-white'
              }`}
            >
              General
            </button>
            <button
              type="button"
              onClick={() => setSection('channels')}
              className={`min-h-[38px] rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                section === 'channels' ? 'bg-[#24242C] text-white' : 'text-[#9898A3] hover:text-white'
              }`}
            >
              Music Channels
            </button>
          </div>
        </div>

        <form onSubmit={handleSave} className="flex-1 space-y-5 overflow-y-auto p-6">
          {section === 'general' ? (
            <>
              <div className="space-y-2">
                <label htmlFor="settings-region-select" className="text-sm font-medium text-[#F4F4F6]">
                  Trending Region
                </label>
                <select
                  id="settings-region-select"
                  value={regionCode}
                  onChange={(e) => onRegionChange(e.target.value)}
                  className="min-h-[46px] w-full rounded-xl border border-white/10 bg-[#0E0E12] px-4 text-sm text-[#F4F4F6] focus:border-[#FF5232]/60 focus:outline-none cursor-pointer"
                >
                  {REGION_OPTIONS.map((reg) => (
                    <option key={reg.code} value={reg.code} className="bg-[#141418]">
                      {reg.label} ({reg.code})
                    </option>
                  ))}
                </select>
              </div>

              <div className="space-y-2">
                <label htmlFor="admin-picks-url-input" className="text-sm font-medium text-[#F4F4F6]">
                  Admin Picks Feed URL
                </label>
                <input
                  id="admin-picks-url-input"
                  type="url"
                  value={draftAdminUrl}
                  onChange={(e) => setDraftAdminUrl(e.target.value)}
                  placeholder={DEFAULT_ADMIN_PICKS_URL}
                  autoComplete="off"
                  spellCheck={false}
                  className="min-h-[46px] w-full rounded-xl border border-white/10 bg-[#0E0E12] px-4 font-mono text-xs text-[#F4F4F6] placeholder-[#6E6E78] focus:border-[#FF5232]/60 focus:outline-none"
                />
                <p className="text-xs leading-relaxed text-[#9898A3]">
                  Optional JSON feed of <code className="font-mono text-[#D4D4DC]">{'{id, title, channel, thumbnail}'}</code>. Direct <code className="font-mono text-[#D4D4DC]">audioUrl</code> / <code className="font-mono text-[#D4D4DC]">streamUrl</code> items play natively in HTML5 audio.
                </p>
              </div>

              <div className="space-y-2.5 rounded-xl border border-white/8 bg-[#0E0E12] p-4">
                <div className="flex items-center gap-2 text-xs font-medium text-white">
                  <Shield className="h-3.5 w-3.5 text-emerald-400" />
                  <span>Ad-Free Mode Status</span>
                </div>
                <dl className="space-y-1.5 text-xs">
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-[#9898A3]">App UI Ads</dt>
                    <dd className="font-mono text-emerald-400">Disabled</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-[#9898A3]">Tracker / Annotation Filter</dt>
                    <dd className="font-mono text-emerald-400">Active (youtube-nocookie)</dd>
                  </div>
                  <div className="flex items-center justify-between gap-4">
                    <dt className="text-[#9898A3]">Direct Audio / Offline Queue</dt>
                    <dd className="font-mono text-emerald-400">100% Ad-Free</dd>
                  </div>
                </dl>
              </div>
            </>
          ) : (
            <div className="space-y-4">
              <div className="flex items-start justify-between gap-3">
                <p className="text-xs leading-relaxed text-[#9898A3]">
                  One official channel ID (<code className="font-mono text-[#D4D4DC]">UC...</code>) or <code className="font-mono text-[#D4D4DC]">@handle</code> per line.
                </p>
                <button
                  type="button"
                  onClick={handleResetChannels}
                  className="inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 text-xs font-medium text-[#D4D4DC] hover:bg-white/10 cursor-pointer"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>Defaults</span>
                </button>
              </div>

              <div className="space-y-1.5">
                <label htmlFor="channels-new-songs" className="text-xs font-medium text-[#F4F4F6]">
                  New Songs Channels
                </label>
                <textarea
                  id="channels-new-songs"
                  rows={3}
                  value={draftNewSongs}
                  onChange={(e) => setDraftNewSongs(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0E0E12] px-3.5 py-2.5 font-mono text-xs text-[#F4F4F6] focus:border-[#FF5232]/60 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="channels-bangla" className="text-xs font-medium text-[#F4F4F6]">
                  Bangla Channels
                </label>
                <textarea
                  id="channels-bangla"
                  rows={3}
                  value={draftBangla}
                  onChange={(e) => setDraftBangla(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0E0E12] px-3.5 py-2.5 font-mono text-xs text-[#F4F4F6] focus:border-[#FF5232]/60 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="channels-hindi" className="text-xs font-medium text-[#F4F4F6]">
                  Hindi Channels
                </label>
                <textarea
                  id="channels-hindi"
                  rows={3}
                  value={draftHindi}
                  onChange={(e) => setDraftHindi(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0E0E12] px-3.5 py-2.5 font-mono text-xs text-[#F4F4F6] focus:border-[#FF5232]/60 focus:outline-none"
                />
              </div>

              <div className="space-y-1.5">
                <label htmlFor="channels-english" className="text-xs font-medium text-[#F4F4F6]">
                  English Channels
                </label>
                <textarea
                  id="channels-english"
                  rows={3}
                  value={draftEnglish}
                  onChange={(e) => setDraftEnglish(e.target.value)}
                  className="w-full rounded-xl border border-white/10 bg-[#0E0E12] px-3.5 py-2.5 font-mono text-xs text-[#F4F4F6] focus:border-[#FF5232]/60 focus:outline-none"
                />
              </div>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 border-t border-white/8 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-white/12 bg-white/5 px-4 text-sm font-medium text-[#D4D4DC] transition-colors hover:bg-white/10 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="inline-flex min-h-[44px] items-center justify-center rounded-xl bg-[#FF5232] px-5 text-sm font-medium text-white transition-colors hover:bg-[#FF6B4F] cursor-pointer"
            >
              Save
            </button>
          </div>

          {section === 'general' && <PWAInstallButton fullWidth />}
        </form>
      </div>
    </div>
  );
};
