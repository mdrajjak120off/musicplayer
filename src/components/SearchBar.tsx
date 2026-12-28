import React, {useEffect, useRef} from 'react';
import {Globe2, Loader2, Search, X} from 'lucide-react';
import {GENRE_CHIPS, REGION_OPTIONS} from '../data/mockCatalog';
import type {GenreKey} from '../types/music';

interface SearchBarProps {
  query: string;
  onQueryChange: (val: string) => void;
  onSubmitSearch: (val: string) => void;
  activeGenre: GenreKey;
  onSelectGenre: (genre: GenreKey) => void;
  regionCode: string;
  onRegionChange: (code: string) => void;
  isLoading: boolean;
  showGenreChips?: boolean;
}

export const SearchBar: React.FC<SearchBarProps> = ({
  query,
  onQueryChange,
  onSubmitSearch,
  activeGenre,
  onSelectGenre,
  regionCode,
  onRegionChange,
  isLoading,
  showGenreChips = false,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        inputRef.current?.focus();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleFormSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSubmitSearch(query);
    inputRef.current?.blur();
  };

  return (
    <section aria-label="Search music" className="space-y-4">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <form onSubmit={handleFormSubmit} className="relative flex-1">
          <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center pl-4 text-[#9898A3]">
            {isLoading ? (
              <Loader2 className="h-4 w-4 animate-spin text-[#FF5232]" />
            ) : (
              <Search className="h-4 w-4" />
            )}
          </div>
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder="Optional search: songs, artists, or lyrics..."
            aria-label="Search music"
            className="min-h-[46px] w-full rounded-xl border border-white/10 bg-[#141418] pl-11 pr-11 text-sm text-[#F4F4F6] placeholder-[#6E6E78] transition-colors focus:border-[#FF5232]/60 focus:bg-[#18181E] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => {
                onQueryChange('');
                onSubmitSearch('');
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className="absolute inset-y-0 right-1 flex w-10 items-center justify-center rounded-lg text-[#9898A3] transition-colors hover:text-white cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </form>

        <div className="relative flex shrink-0 items-center">
          <Globe2 className="pointer-events-none absolute left-3.5 h-4 w-4 text-[#9898A3]" />
          <select
            value={regionCode}
            onChange={(e) => onRegionChange(e.target.value)}
            aria-label="Trending music region"
            className="min-h-[46px] w-full appearance-none rounded-xl border border-white/10 bg-[#141418] pl-10 pr-8 text-sm text-[#F4F4F6] transition-colors hover:border-white/20 focus:border-[#FF5232]/60 focus:outline-none sm:w-[176px] cursor-pointer"
          >
            {REGION_OPTIONS.map((reg) => (
              <option key={reg.code} value={reg.code} className="bg-[#141418] text-[#F4F4F6]">
                {reg.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {showGenreChips && (
        <div
          role="tablist"
          aria-label="Filter search by genre"
          className="no-scrollbar -mx-4 flex items-center gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:px-0"
        >
          {GENRE_CHIPS.map((chip) => {
            const isActive = activeGenre === chip.key;
            return (
              <button
                key={chip.key}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelectGenre(chip.key)}
                className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-lg px-3.5 text-xs font-medium transition-colors duration-150 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#FF5232] cursor-pointer sm:text-sm ${
                  isActive
                    ? 'bg-[#FF5232] text-white'
                    : 'bg-[#141418] text-[#B4B4BE] hover:bg-[#1E1E25] hover:text-white'
                }`}
              >
                {chip.label}
              </button>
            );
          })}
        </div>
      )}
    </section>
  );
};
