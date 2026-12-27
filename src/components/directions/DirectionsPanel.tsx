import React, { useState } from 'react';
import {
  ArrowUpDown,
  Bike,
  Car,
  Clock,
  Footprints,
  Loader2,
  Navigation,
  Route,
  X,
} from 'lucide-react';
import { LocationData, TravelMode } from '../../types/location';
import { GlobalSearchBar } from '../search/GlobalSearchBar';
import { calculateRoute } from '../../services/routing';
import { useExplorer } from '../../context/ExplorerContext';
import { formatDistance, formatDistanceMiles, formatDuration } from '../../utils/format';
import { ErrorBanner } from '../ui/ErrorBanner';

interface DirectionsPanelProps {
  onClose?: () => void;
  className?: string;
}

const MODES: Array<{ id: TravelMode; label: string; icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'driving', label: 'Drive', icon: Car },
  { id: 'walking', label: 'Walk', icon: Footprints },
  { id: 'cycling', label: 'Cycle', icon: Bike },
];

export const DirectionsPanel: React.FC<DirectionsPanelProps> = ({ onClose, className = '' }) => {
  const {
    routeOrigin,
    setRouteOrigin,
    routeDestination,
    setRouteDestination,
    activeRoute,
    setActiveRoute,
    userLocation,
    locateUser,
    isLocating,
    pushToast,
  } = useExplorer();

  const [mode, setMode] = useState<TravelMode>('driving');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showSteps, setShowSteps] = useState(false);

  const handleCalculate = async (
    origin = routeOrigin,
    destination = routeDestination,
    travelMode = mode
  ) => {
    if (!origin || !destination) {
      setError('Select both a starting point and a destination.');
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const result = await calculateRoute(origin, destination, travelMode);
      setActiveRoute(result);
    } catch (err) {
      setActiveRoute(null);
      setError((err as Error).message || 'Could not calculate route.');
    } finally {
      setLoading(false);
    }
  };

  const handleSwap = () => {
    const nextOrigin = routeDestination;
    const nextDest = routeOrigin;
    setRouteOrigin(nextOrigin);
    setRouteDestination(nextDest);
    if (nextOrigin && nextDest) {
      handleCalculate(nextOrigin, nextDest, mode);
    }
  };

  const handleUseMyLocation = async () => {
    const loc = userLocation ?? (await locateUser());
    if (loc) {
      setRouteOrigin(loc);
      pushToast({ title: 'Starting point set to your location', variant: 'info' });
    }
  };

  const handleClear = () => {
    setRouteOrigin(null);
    setRouteDestination(null);
    setActiveRoute(null);
    setError(null);
  };

  return (
    <div className={`glass-panel-strong rounded-2xl p-4 sm:p-5 space-y-4 ${className}`}>
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-xl bg-[#43D9C5]/15 text-[#43D9C5]">
            <Route className="h-4 w-4" />
          </div>
          <div>
            <h3 className="font-display text-sm font-semibold text-[#F8FAFC]">Directions</h3>
            <p className="text-[11px] text-[#94A3B8]">Powered by OSRM routing</p>
          </div>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            aria-label="Close directions panel"
            className="rounded-lg p-1.5 text-[#94A3B8] hover:bg-white/[0.08] hover:text-white transition"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Mode Pills */}
      <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-white/[0.03] p-1 border border-white/[0.06]">
        {MODES.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            type="button"
            onClick={() => {
              setMode(id);
              if (routeOrigin && routeDestination) {
                handleCalculate(routeOrigin, routeDestination, id);
              }
            }}
            className={`flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-medium transition ${
              mode === id
                ? 'bg-[#6C8CFF]/20 text-[#F8FAFC] border border-[#6C8CFF]/35'
                : 'text-[#94A3B8] hover:text-white border border-transparent'
            }`}
          >
            <Icon className="h-3.5 w-3.5" />
            {label}
          </button>
        ))}
      </div>

      {/* Origin & Destination Pickers */}
      <div className="space-y-2.5 relative">
        <div>
          <div className="mb-1 flex items-center justify-between">
            <label className="text-[11px] font-medium uppercase tracking-wider text-[#43D9C5]">
              A · Starting point
            </label>
            <button
              type="button"
              onClick={handleUseMyLocation}
              disabled={isLocating}
              className="inline-flex items-center gap-1 text-[11px] font-medium text-[#94A3B8] hover:text-[#43D9C5] transition"
            >
              <Navigation className="h-3 w-3" /> Use my location
            </button>
          </div>
          <GlobalSearchBar
            size="compact"
            showButton={false}
            placeholder="Search origin..."
            value={routeOrigin?.name ?? ''}
            onSelect={(loc: LocationData) => setRouteOrigin(loc)}
          />
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleSwap}
            aria-label="Swap starting point and destination"
            className="flex h-7 w-7 items-center justify-center rounded-full border border-white/10 bg-[#101827] text-[#94A3B8] hover:border-[#6C8CFF]/40 hover:text-white transition"
          >
            <ArrowUpDown className="h-3.5 w-3.5" />
          </button>
        </div>

        <div>
          <label className="mb-1 block text-[11px] font-medium uppercase tracking-wider text-[#6C8CFF]">
            B · Destination
          </label>
          <GlobalSearchBar
            size="compact"
            showButton={false}
            placeholder="Search destination..."
            value={routeDestination?.name ?? ''}
            onSelect={(loc: LocationData) => setRouteDestination(loc)}
          />
        </div>
      </div>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => handleCalculate()}
          disabled={loading || !routeOrigin || !routeDestination}
          className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6C8CFF] to-[#43D9C5] px-4 py-2.5 text-sm font-semibold text-[#080D19] transition hover:brightness-110 disabled:opacity-45 disabled:cursor-not-allowed"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              Calculating route...
            </>
          ) : (
            <>
              <Route className="h-4 w-4" />
              Get Route
            </>
          )}
        </button>
        {(activeRoute || routeOrigin || routeDestination) && (
          <button
            type="button"
            onClick={handleClear}
            className="rounded-xl border border-white/10 bg-white/[0.04] px-3.5 py-2.5 text-xs font-medium text-[#94A3B8] hover:bg-white/[0.08] hover:text-white transition"
          >
            Clear
          </button>
        )}
      </div>

      {error && <ErrorBanner title="Route unavailable" message={error} />}

      {/* Active Route Summary */}
      {activeRoute && (
        <div className="rounded-xl border border-[#43D9C5]/25 bg-[#43D9C5]/[0.06] p-4 space-y-3 animate-fade-in">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#94A3B8]">Est. Duration</p>
              <p className="mt-0.5 flex items-center gap-1.5 font-display text-xl font-bold text-[#F8FAFC]">
                <Clock className="h-4 w-4 text-[#43D9C5]" />
                {formatDuration(activeRoute.duration)}
              </p>
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-[#94A3B8]">Distance</p>
              <p className="mt-0.5 font-display text-xl font-bold text-[#F8FAFC]">
                {formatDistance(activeRoute.distance)}
              </p>
              <p className="text-[11px] text-[#94A3B8]">
                {formatDistanceMiles(activeRoute.distance)}
              </p>
            </div>
          </div>

          {activeRoute.note && (
            <p className="text-[11px] text-[#94A3B8] border-t border-white/[0.06] pt-2">
              {activeRoute.note}
            </p>
          )}

          {activeRoute.steps.length > 0 && (
            <div className="border-t border-white/[0.06] pt-2">
              <button
                type="button"
                onClick={() => setShowSteps((v) => !v)}
                className="text-xs font-medium text-[#43D9C5] hover:underline"
              >
                {showSteps ? 'Hide turn-by-turn steps' : `Show ${activeRoute.steps.length} turn-by-turn steps`}
              </button>

              {showSteps && (
                <ol className="mt-2.5 max-h-52 overflow-y-auto space-y-2 pr-1">
                  {activeRoute.steps.map((step, i) => (
                    <li
                      key={i}
                      className="flex items-start justify-between gap-2 text-xs text-[#CBD5E1] border-b border-white/[0.04] pb-2 last:border-b-0"
                    >
                      <span className="leading-relaxed">
                        <span className="mr-1.5 font-mono text-[10px] text-[#64748B]">
                          {String(i + 1).padStart(2, '0')}
                        </span>
                        {step.instruction}
                      </span>
                      <span className="shrink-0 font-mono text-[10px] text-[#94A3B8]">
                        {formatDistance(step.distance)}
                      </span>
                    </li>
                  ))}
                </ol>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
