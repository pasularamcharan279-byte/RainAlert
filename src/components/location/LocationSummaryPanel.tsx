import React from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowUpRight,
  Bookmark,
  Check,
  Compass,
  Copy,
  MapPin,
  Route,
  X,
} from 'lucide-react';
import { LocationData } from '../../types/location';
import { useExplorer } from '../../context/ExplorerContext';
import {
  buildLocationQueryString,
  countryCodeToFlag,
  formatCategoryLabel,
  formatCoord,
} from '../../utils/format';

interface LocationSummaryPanelProps {
  location: LocationData;
  onClose?: () => void;
  onFindNearby?: (loc: LocationData) => void;
  onDirectionsTo?: (loc: LocationData) => void;
}

export const LocationSummaryPanel: React.FC<LocationSummaryPanelProps> = ({
  location,
  onClose,
  onFindNearby,
  onDirectionsTo,
}) => {
  const { isSaved, toggleSavePlace, setRouteDestination, pushToast } = useExplorer();
  const navigate = useNavigate();
  const saved = isSaved(location);

  const handleCopyCoords = async () => {
    try {
      await navigator.clipboard.writeText(
        `${location.lat.toFixed(6)}, ${location.lon.toFixed(6)}`
      );
      pushToast({ title: 'Coordinates copied', variant: 'success' });
    } catch {
      pushToast({ title: 'Could not copy coordinates', variant: 'error' });
    }
  };

  const handleDirections = () => {
    if (onDirectionsTo) {
      onDirectionsTo(location);
    } else {
      setRouteDestination(location);
      navigate('/explore?panel=directions');
    }
  };

  const handleNearby = () => {
    if (onFindNearby) {
      onFindNearby(location);
    } else {
      navigate(
        `/nearby?lat=${location.lat.toFixed(5)}&lon=${location.lon.toFixed(5)}&name=${encodeURIComponent(location.name)}`
      );
    }
  };

  return (
    <div className="glass-panel-strong rounded-2xl p-4 sm:p-5 space-y-4 animate-fade-up">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            {location.type && (
              <span className="inline-flex items-center rounded-full border border-[#6C8CFF]/30 bg-[#6C8CFF]/15 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#6C8CFF]">
                {formatCategoryLabel(location.type)}
              </span>
            )}
            {location.countryCode && (
              <span className="text-xs text-[#94A3B8]">
                {countryCodeToFlag(location.countryCode)} {location.country}
              </span>
            )}
          </div>
          <h3 className="mt-2 font-display text-lg font-bold text-[#F8FAFC] leading-snug">
            {location.name}
          </h3>
          <p className="mt-1 text-xs text-[#94A3B8] leading-relaxed">{location.address}</p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close location panel"
            className="shrink-0 rounded-lg p-1.5 text-[#94A3B8] hover:bg-white/[0.08] hover:text-white transition"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Metadata grid */}
      <div className="grid grid-cols-2 gap-2 text-xs">
        <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-2.5">
          <p className="text-[10px] uppercase tracking-wider text-[#64748B]">City / Region</p>
          <p className="mt-0.5 truncate font-medium text-[#E2E8F0]">
            {location.city || location.state || '—'}
          </p>
        </div>
        <div className="rounded-xl bg-white/[0.03] border border-white/[0.06] p-2.5">
          <p className="text-[10px] uppercase tracking-wider text-[#64748B]">State / Country</p>
          <p className="mt-0.5 truncate font-medium text-[#E2E8F0]">
            {location.state || location.country || '—'}
          </p>
        </div>
      </div>

      {/* Coordinates bar */}
      <div className="flex items-center justify-between gap-2 rounded-xl bg-white/[0.03] border border-white/[0.06] px-3 py-2">
        <div className="flex items-center gap-2 min-w-0">
          <MapPin className="h-3.5 w-3.5 shrink-0 text-[#43D9C5]" />
          <span className="truncate font-mono text-[11px] text-[#CBD5E1]">
            {formatCoord(location.lat, 'lat')} · {formatCoord(location.lon, 'lon')}
          </span>
        </div>
        <button
          type="button"
          onClick={handleCopyCoords}
          aria-label="Copy coordinates"
          className="shrink-0 rounded-md p-1 text-[#94A3B8] hover:bg-white/10 hover:text-white transition"
        >
          <Copy className="h-3.5 w-3.5" />
        </button>
      </div>

      {/* Primary actions */}
      <div className="grid grid-cols-2 gap-2">
        <Link
          to={buildLocationQueryString(location)}
          className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-xl bg-gradient-to-r from-[#6C8CFF] to-[#43D9C5] px-4 py-2.5 text-xs font-semibold text-[#080D19] transition hover:brightness-110"
        >
          View Full Location Details <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
        <button
          type="button"
          onClick={handleNearby}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl glass-button px-3 py-2 text-xs font-medium text-[#E2E8F0]"
        >
          <Compass className="h-3.5 w-3.5 text-[#43D9C5]" /> Nearby
        </button>
        <button
          type="button"
          onClick={handleDirections}
          className="inline-flex items-center justify-center gap-1.5 rounded-xl glass-button px-3 py-2 text-xs font-medium text-[#E2E8F0]"
        >
          <Route className="h-3.5 w-3.5 text-[#6C8CFF]" /> Directions
        </button>
      </div>

      <button
        type="button"
        onClick={() => toggleSavePlace(location)}
        className={`flex w-full items-center justify-center gap-2 rounded-xl border px-3 py-2 text-xs font-medium transition ${
          saved
            ? 'border-[#43D9C5]/35 bg-[#43D9C5]/12 text-[#43D9C5]'
            : 'border-white/[0.08] bg-white/[0.03] text-[#CBD5E1] hover:bg-white/[0.07]'
        }`}
      >
        {saved ? (
          <>
            <Check className="h-3.5 w-3.5" /> Saved in your places
          </>
        ) : (
          <>
            <Bookmark className="h-3.5 w-3.5" /> Save to Favourites
          </>
        )}
      </button>
    </div>
  );
};
