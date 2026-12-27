import React, { useEffect, useRef, useState } from 'react';
import {
  Clock,
  Loader2,
  MapPin,
  Navigation,
  Search,
  Sparkles,
  X,
  AlertCircle,
} from 'lucide-react';
import { LocationData } from '../../types/location';
import { searchLocations } from '../../services/geocoding';
import { useExplorer } from '../../context/ExplorerContext';
import { countryCodeToFlag, formatCategoryLabel } from '../../utils/format';

interface GlobalSearchBarProps {
  placeholder?: string;
  size?: 'hero' | 'compact';
  value?: string;
  onSelect: (location: LocationData) => void;
  onLocateClick?: () => void;
  showButton?: boolean;
  buttonLabel?: string;
  className?: string;
  autoFocus?: boolean;
}

export const GlobalSearchBar: React.FC<GlobalSearchBarProps> = ({
  placeholder = 'Search any city, country, landmark or address...',
  size = 'hero',
  value,
  onSelect,
  onLocateClick,
  showButton = true,
  buttonLabel = 'Explore',
  className = '',
  autoFocus = false,
}) => {
  const { recentSearches, userLocation, isLocating, locateUser } = useExplorer();
  const [query, setQuery] = useState(value ?? '');
  const [results, setResults] = useState<LocationData[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [hasSearched, setHasSearched] = useState(false);
  const [activeIndex, setActiveIndex] = useState(-1);

  const containerRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);
  const skipNextFetch = useRef(false);

  useEffect(() => {
    if (value !== undefined) {
      skipNextFetch.current = true;
      setQuery(value);
    }
  }, [value]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, []);

  useEffect(() => {
    if (skipNextFetch.current) {
      skipNextFetch.current = false;
      return;
    }

    const trimmed = query.trim();
    if (trimmed.length < 2) {
      abortRef.current?.abort();
      setResults([]);
      setError(null);
      setIsLoading(false);
      setHasSearched(false);
      setActiveIndex(-1);
      return;
    }

    setIsLoading(true);
    setError(null);
    const timer = window.setTimeout(async () => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      try {
        const items = await searchLocations(trimmed, {
          limit: 7,
          signal: controller.signal,
          biasLat: userLocation?.lat,
          biasLon: userLocation?.lon,
        });
        setResults(items);
        setHasSearched(true);
        setActiveIndex(items.length > 0 ? 0 : -1);
      } catch (err) {
        if ((err as Error).name === 'AbortError') return;
        setError((err as Error).message || 'Could not reach the geocoding service.');
        setResults([]);
        setHasSearched(true);
      } finally {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }, 420);

    return () => {
      window.clearTimeout(timer);
      abortRef.current?.abort();
    };
  }, [query, userLocation?.lat, userLocation?.lon]);

  const handleChoose = (loc: LocationData) => {
    skipNextFetch.current = true;
    setQuery(loc.name);
    setOpen(false);
    setActiveIndex(-1);
    onSelect(loc);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (activeIndex >= 0 && results[activeIndex]) {
      handleChoose(results[activeIndex]);
      return;
    }
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      inputRef.current?.focus();
      setOpen(true);
      return;
    }
    if (results.length > 0) {
      handleChoose(results[0]);
      return;
    }
    setOpen(true);
    setIsLoading(true);
    setError(null);
    try {
      const items = await searchLocations(trimmed, {
        limit: 7,
        biasLat: userLocation?.lat,
        biasLon: userLocation?.lon,
      });
      setResults(items);
      setHasSearched(true);
      if (items.length > 0) {
        handleChoose(items[0]);
      }
    } catch (err) {
      setError((err as Error).message || 'Search failed. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    const visibleList = query.trim().length < 2 ? recentSearches.slice(0, 5) : results;
    if (!open && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      setOpen(true);
      return;
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      if (visibleList.length === 0) return;
      setActiveIndex((prev) => (prev + 1) % visibleList.length);
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      if (visibleList.length === 0) return;
      setActiveIndex((prev) => (prev <= 0 ? visibleList.length - 1 : prev - 1));
    } else if (e.key === 'Escape') {
      setOpen(false);
      inputRef.current?.blur();
    } else if (e.key === 'Enter' && open && activeIndex >= 0 && visibleList[activeIndex]) {
      e.preventDefault();
      handleChoose(visibleList[activeIndex]);
    }
  };

  const handleLocate = async () => {
    if (onLocateClick) {
      onLocateClick();
      return;
    }
    const loc = await locateUser();
    if (loc) handleChoose(loc);
  };

  const isHero = size === 'hero';
  const showRecents = open && query.trim().length < 2 && recentSearches.length > 0;
  const showResultsPanel = open && query.trim().length >= 2;

  return (
    <div ref={containerRef} className={`relative w-full ${className}`}>
      <form
        onSubmit={handleSubmit}
        role="search"
        className={`relative flex items-center gap-2 transition-all duration-300 ${
          isHero
            ? 'rounded-2xl glass-panel-strong p-2 pl-4 sm:pl-5 border-white/[0.12] focus-within:border-[#6C8CFF]/55 focus-within:shadow-[0_0_0_4px_rgba(108,140,255,0.12),0_20px_50px_rgba(0,0,0,0.55)]'
            : 'rounded-xl glass-panel-strong px-3 py-1.5 border-white/[0.1] focus-within:border-[#6C8CFF]/50'
        }`}
      >
        {isLoading ? (
          <Loader2
            className={`shrink-0 animate-spin text-[#6C8CFF] ${isHero ? 'h-5 w-5' : 'h-4 w-4'}`}
          />
        ) : (
          <Search
            className={`shrink-0 text-[#94A3B8] ${isHero ? 'h-5 w-5' : 'h-4 w-4'}`}
          />
        )}

        <input
          ref={inputRef}
          type="text"
          value={query}
          autoFocus={autoFocus}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          aria-label={placeholder}
          aria-autocomplete="list"
          aria-expanded={showRecents || showResultsPanel}
          autoComplete="off"
          className={`w-full min-w-0 bg-transparent text-[#F8FAFC] placeholder-[#64748B] focus:outline-none ${
            isHero ? 'py-2.5 text-sm sm:text-base' : 'py-1.5 text-sm'
          }`}
        />

        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults([]);
              setError(null);
              setHasSearched(false);
              inputRef.current?.focus();
            }}
            aria-label="Clear search"
            className="shrink-0 rounded-lg p-1.5 text-[#94A3B8] hover:bg-white/[0.08] hover:text-white transition"
          >
            <X className="h-4 w-4" />
          </button>
        )}

        <button
          type="button"
          onClick={handleLocate}
          disabled={isLocating}
          title="Use current location"
          aria-label="Use current location"
          className={`shrink-0 rounded-xl text-[#94A3B8] hover:bg-[#43D9C5]/10 hover:text-[#43D9C5] transition ${
            isHero ? 'p-2.5 border border-white/[0.06]' : 'p-1.5'
          }`}
        >
          <Navigation className={`h-4 w-4 ${isLocating ? 'animate-pulse text-[#43D9C5]' : ''}`} />
        </button>

        {showButton && (
          <button
            type="submit"
            className={`shrink-0 inline-flex items-center justify-center gap-2 rounded-xl font-medium text-[#080D19] bg-gradient-to-r from-[#6C8CFF] to-[#43D9C5] transition-all duration-200 hover:brightness-110 hover:shadow-glow active:scale-[0.98] ${
              isHero ? 'px-5 sm:px-6 py-2.5 text-sm font-semibold' : 'px-3.5 py-2 text-xs font-semibold'
            }`}
          >
            <span>{buttonLabel}</span>
          </button>
        )}
      </form>

      {/* Dropdown: Recent Searches */}
      {showRecents && (
        <div
          role="listbox"
          aria-label="Recent searches"
          className="absolute left-0 right-0 mt-2.5 rounded-2xl glass-panel-strong overflow-hidden z-[900] animate-fade-in border border-white/[0.12]"
        >
          <div className="flex items-center gap-2 px-4 py-2.5 border-b border-white/[0.06] text-[11px] font-medium uppercase tracking-wider text-[#94A3B8]">
            <Clock className="h-3.5 w-3.5 text-[#6C8CFF]" />
            Recent explorations
          </div>
          <ul className="max-h-72 overflow-y-auto py-1.5">
            {recentSearches.slice(0, 5).map((item, idx) => (
              <li key={item.id}>
                <button
                  type="button"
                  role="option"
                  aria-selected={activeIndex === idx}
                  onMouseEnter={() => setActiveIndex(idx)}
                  onClick={() => handleChoose(item)}
                  className={`flex w-full items-center gap-3 px-4 py-2.5 text-left transition ${
                    activeIndex === idx ? 'bg-white/[0.08]' : 'hover:bg-white/[0.05]'
                  }`}
                >
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/[0.05] text-[#94A3B8]">
                    <Clock className="h-3.5 w-3.5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-[#F8FAFC]">
                      {countryCodeToFlag(item.countryCode)} {item.name}
                    </p>
                    <p className="truncate text-xs text-[#94A3B8]">{item.address}</p>
                  </div>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {/* Dropdown: Live Search Results */}
      {showResultsPanel && (
        <div
          role="listbox"
          aria-label="Search suggestions"
          className="absolute left-0 right-0 mt-2.5 rounded-2xl glass-panel-strong overflow-hidden z-[900] animate-fade-in border border-white/[0.12]"
        >
          {error ? (
            <div className="flex items-start gap-3 p-4 text-sm text-rose-200">
              <AlertCircle className="h-4.5 w-4.5 shrink-0 text-rose-400 mt-0.5" />
              <div>
                <p className="font-medium">Unable to search right now</p>
                <p className="mt-0.5 text-xs text-rose-200/75">{error}</p>
              </div>
            </div>
          ) : isLoading && results.length === 0 ? (
            <div className="flex items-center justify-center gap-2.5 px-4 py-8 text-sm text-[#94A3B8]">
              <Loader2 className="h-4 w-4 animate-spin text-[#6C8CFF]" />
              Searching worldwide locations...
            </div>
          ) : hasSearched && results.length === 0 ? (
            <div className="px-4 py-8 text-center">
              <Sparkles className="mx-auto h-5 w-5 text-[#64748B]" />
              <p className="mt-2 text-sm font-medium text-[#F8FAFC]">No places found</p>
              <p className="mt-0.5 text-xs text-[#94A3B8]">
                Try a broader city, country, landmark, or full address.
              </p>
            </div>
          ) : (
            <ul className="max-h-80 overflow-y-auto py-1.5 divide-y divide-white/[0.04]">
              {results.map((item, idx) => (
                <li key={item.id}>
                  <button
                    type="button"
                    role="option"
                    aria-selected={activeIndex === idx}
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => handleChoose(item)}
                    className={`flex w-full items-start gap-3 px-4 py-3 text-left transition ${
                      activeIndex === idx ? 'bg-[#6C8CFF]/12' : 'hover:bg-white/[0.05]'
                    }`}
                  >
                    <div
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border transition ${
                        activeIndex === idx
                          ? 'border-[#6C8CFF]/40 bg-[#6C8CFF]/20 text-[#6C8CFF]'
                          : 'border-white/[0.08] bg-white/[0.04] text-[#94A3B8]'
                      }`}
                    >
                      <MapPin className="h-4 w-4" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center justify-between gap-2">
                        <p className="truncate text-sm font-semibold text-[#F8FAFC]">
                          {countryCodeToFlag(item.countryCode)} {item.name}
                        </p>
                        {item.type && (
                          <span className="shrink-0 rounded-full border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 text-[10px] font-medium text-[#94A3B8]">
                            {formatCategoryLabel(item.type)}
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 truncate text-xs text-[#94A3B8]">
                        {item.address || item.displayName}
                      </p>
                      <p className="mt-1 font-mono text-[10px] text-[#64748B]">
                        {item.lat.toFixed(4)}°, {item.lon.toFixed(4)}°
                      </p>
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <div className="flex items-center justify-between px-4 py-2 border-t border-white/[0.06] bg-white/[0.02] text-[10px] text-[#64748B]">
            <span>Use ↑ ↓ to navigate · Enter to select</span>
            <span>OpenStreetMap data</span>
          </div>
        </div>
      )}
    </div>
  );
};
