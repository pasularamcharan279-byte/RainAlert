import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Bookmark,
  Download,
  MapPin,
  Route,
  Search,
  Trash2,
} from 'lucide-react';
import { useExplorer } from '../context/ExplorerContext';
import { InteractiveMap } from '../components/map/InteractiveMap';
import { GlassCard } from '../components/ui/GlassCard';
import { EmptyState } from '../components/ui/EmptyState';
import {
  buildLocationQueryString,
  countryCodeToFlag,
  formatCoord,
  formatRelativeDate,
} from '../utils/format';

export const SavedPlacesPage: React.FC = () => {
  const {
    savedPlaces,
    removeSavedPlace,
    updateSavedNote,
    clearSavedPlaces,
    setRouteDestination,
    setSelectedLocation,
    pushToast,
  } = useExplorer();
  const navigate = useNavigate();

  const [filterText, setFilterText] = useState('');
  const [sortBy, setSortBy] = useState<'newest' | 'name' | 'country'>('newest');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');

  const filtered = useMemo(() => {
    const q = filterText.trim().toLowerCase();
    let list = savedPlaces.filter(
      (p) =>
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.address || '').toLowerCase().includes(q) ||
        (p.country || '').toLowerCase().includes(q) ||
        (p.notes || '').toLowerCase().includes(q)
    );
    if (sortBy === 'name') {
      list = [...list].sort((a, b) => a.name.localeCompare(b.name));
    } else if (sortBy === 'country') {
      list = [...list].sort((a, b) => (a.country || '').localeCompare(b.country || ''));
    } else {
      list = [...list].sort(
        (a, b) => new Date(b.savedAt).getTime() - new Date(a.savedAt).getTime()
      );
    }
    return list;
  }, [savedPlaces, filterText, sortBy]);

  const uniqueCountries = useMemo(
    () => new Set(savedPlaces.map((p) => p.country).filter(Boolean)).size,
    [savedPlaces]
  );

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(savedPlaces, null, 2)], {
      type: 'application/json',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `world-explorer-saved-places.json`;
    a.click();
    URL.revokeObjectURL(url);
    pushToast({ title: 'Exported saved places as JSON', variant: 'success' });
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 animate-fade-in">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6C8CFF]">
            Personal Atlas
          </p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
            Saved Places
          </h1>
          <p className="mt-1.5 text-sm text-[#94A3B8]">
            Your bookmarked destinations, stored privately in local browser storage.
          </p>
        </div>

        {savedPlaces.length > 0 && (
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleExport}
              className="inline-flex items-center gap-2 rounded-xl glass-button px-3.5 py-2 text-xs font-medium text-[#CBD5E1]"
            >
              <Download className="h-3.5 w-3.5 text-[#43D9C5]" /> Export JSON
            </button>
            <button
              type="button"
              onClick={clearSavedPlaces}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-500/20 bg-rose-500/10 px-3.5 py-2 text-xs font-medium text-rose-300 hover:bg-rose-500/20 transition"
            >
              <Trash2 className="h-3.5 w-3.5" /> Clear All
            </button>
          </div>
        )}
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-4">
        <GlassCard className="p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Bookmarked Places</p>
          <p className="mt-1 font-display text-3xl font-bold text-[#F8FAFC]">
            {savedPlaces.length}
          </p>
        </GlassCard>
        <GlassCard className="p-4 sm:p-5">
          <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Countries Covered</p>
          <p className="mt-1 font-display text-3xl font-bold text-[#43D9C5]">
            {uniqueCountries}
          </p>
        </GlassCard>
        <GlassCard className="p-4 sm:p-5 col-span-2 sm:col-span-1">
          <p className="text-[11px] uppercase tracking-wider text-[#94A3B8]">Storage</p>
          <p className="mt-1 font-display text-xl font-bold text-[#6C8CFF]">Local Device</p>
          <p className="text-[11px] text-[#64748B]">Instant &amp; private persistence</p>
        </GlassCard>
      </div>

      {savedPlaces.length === 0 ? (
        <EmptyState
          icon={Bookmark}
          title="Your saved collection is empty"
          description="Search for cities, landmarks, or hidden gems on the map and bookmark them to build your personal travel atlas."
          action={
            <Link
              to="/explore"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6C8CFF] to-[#43D9C5] px-5 py-2.5 text-sm font-semibold text-[#080D19] hover:brightness-110 transition"
            >
              Start Exploring <ArrowUpRight className="h-4 w-4" />
            </Link>
          }
        />
      ) : (
        <>
          {/* Map Overview of all Saved Places */}
          <InteractiveMap
            markers={filtered}
            zoom={2}
            heightClass="h-[340px] sm:h-[400px]"
            onSelectMarker={(loc) => setSelectedLocation(loc, { recordRecent: false })}
          />

          {/* Search & Sort Controls */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#64748B]" />
              <input
                type="text"
                value={filterText}
                onChange={(e) => setFilterText(e.target.value)}
                placeholder="Filter saved places or notes..."
                className="w-full rounded-xl border border-white/[0.08] bg-white/[0.03] pl-10 pr-4 py-2.5 text-sm text-[#F8FAFC] placeholder-[#64748B] focus:border-[#6C8CFF]/50 focus:outline-none"
              />
            </div>

            <div className="flex items-center gap-1.5">
              <span className="text-[11px] uppercase tracking-wider text-[#64748B] mr-1">
                Sort
              </span>
              {(['newest', 'name', 'country'] as const).map((opt) => (
                <button
                  key={opt}
                  type="button"
                  onClick={() => setSortBy(opt)}
                  className={`rounded-lg px-3 py-1.5 text-xs font-medium capitalize transition ${
                    sortBy === opt
                      ? 'bg-[#6C8CFF]/20 text-[#6C8CFF] border border-[#6C8CFF]/35'
                      : 'bg-white/[0.03] text-[#94A3B8] border border-white/[0.06] hover:text-white'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>

          {/* Saved Cards Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filtered.map((place) => {
              const isEditing = editingId === place.id;
              return (
                <GlassCard
                  key={place.id}
                  interactive
                  className="p-5 flex flex-col justify-between gap-4"
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-medium text-[#CBD5E1]">
                        <MapPin className="h-3 w-3 text-[#6C8CFF]" />
                        {countryCodeToFlag(place.countryCode)} {place.country || 'Saved'}
                      </span>
                      <span className="text-[11px] text-[#64748B]">
                        {formatRelativeDate(place.savedAt)}
                      </span>
                    </div>

                    <h3 className="mt-3 font-display text-lg font-bold text-[#F8FAFC]">
                      {place.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#94A3B8] line-clamp-2">{place.address}</p>
                    <p className="mt-2 font-mono text-[10px] text-[#64748B]">
                      {formatCoord(place.lat, 'lat', 4)} · {formatCoord(place.lon, 'lon', 4)}
                    </p>

                    {/* Personal Notes */}
                    <div className="mt-3 pt-3 border-t border-white/[0.06]">
                      {isEditing ? (
                        <div className="space-y-2">
                          <textarea
                            rows={2}
                            value={noteDraft}
                            onChange={(e) => setNoteDraft(e.target.value)}
                            placeholder="Add a travel note..."
                            className="w-full rounded-lg border border-[#6C8CFF]/40 bg-[#080D19] px-2.5 py-1.5 text-xs text-[#F8FAFC] focus:outline-none"
                          />
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => {
                                updateSavedNote(place.id, noteDraft);
                                setEditingId(null);
                                pushToast({ title: 'Note saved', variant: 'success' });
                              }}
                              className="rounded-lg bg-[#6C8CFF] px-2.5 py-1 text-[11px] font-semibold text-[#080D19]"
                            >
                              Save note
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingId(null)}
                              className="text-[11px] text-[#94A3B8] hover:text-white"
                            >
                              Cancel
                            </button>
                          </div>
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingId(place.id);
                            setNoteDraft(place.notes || '');
                          }}
                          className="text-left text-xs text-[#94A3B8] hover:text-[#F8FAFC] transition w-full"
                        >
                          {place.notes ? (
                            <span className="italic text-[#CBD5E1]">“{place.notes}”</span>
                          ) : (
                            <span className="text-[#64748B] hover:text-[#6C8CFF]">
                              + Add personal note
                            </span>
                          )}
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Card Actions */}
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-white/[0.06]">
                    <div className="flex items-center gap-1.5">
                      <Link
                        to={buildLocationQueryString(place)}
                        className="inline-flex items-center gap-1 rounded-lg bg-white/[0.05] px-2.5 py-1.5 text-xs font-medium text-[#E2E8F0] hover:bg-white/[0.1] transition"
                      >
                        Details <ArrowUpRight className="h-3 w-3" />
                      </Link>
                      <button
                        type="button"
                        onClick={() => {
                          setRouteDestination(place);
                          navigate('/explore?panel=directions');
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-white/[0.05] px-2.5 py-1.5 text-xs font-medium text-[#CBD5E1] hover:bg-[#43D9C5]/15 hover:text-[#43D9C5] transition"
                      >
                        <Route className="h-3 w-3" /> Route
                      </button>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeSavedPlace(place.id)}
                      aria-label={`Remove ${place.name}`}
                      className="rounded-lg p-1.5 text-[#64748B] hover:bg-rose-500/15 hover:text-rose-400 transition"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </GlassCard>
              );
            })}
          </div>
        </>
      )}
    </div>
  );
};
