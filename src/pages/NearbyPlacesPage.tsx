import React, { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  ArrowUpRight,
  BedDouble,
  Bookmark,
  Check,
  Coffee,
  Compass,
  Landmark,
  MapPin,
  Navigation,
  Sparkles,
  Trees,
  Utensils,
} from 'lucide-react';
import { GlobalSearchBar } from '../components/search/GlobalSearchBar';
import { InteractiveMap } from '../components/map/InteractiveMap';
import { GlassCard } from '../components/ui/GlassCard';
import { EmptyState } from '../components/ui/EmptyState';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import { PlaceListSkeleton } from '../components/ui/LoadingSkeleton';
import { useExplorer } from '../context/ExplorerContext';
import { fetchNearbyPlaces } from '../services/nearby';
import { reverseGeocode } from '../services/geocoding';
import { LocationData, NearbyCategory, NearbyPlace } from '../types/location';
import { CATEGORY_COLORS } from '../components/map/mapIcons';
import { buildLocationQueryString, formatDistance } from '../utils/format';

const CATEGORIES: Array<{
  id: NearbyCategory;
  label: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'all', label: 'All Places', icon: Sparkles },
  { id: 'attractions', label: 'Attractions', icon: Compass },
  { id: 'restaurants', label: 'Restaurants', icon: Utensils },
  { id: 'parks', label: 'Parks', icon: Trees },
  { id: 'museums', label: 'Museums', icon: Landmark },
  { id: 'landmarks', label: 'Landmarks', icon: MapPin },
  { id: 'cafes', label: 'Cafés', icon: Coffee },
  { id: 'hotels', label: 'Hotels', icon: BedDouble },
];

const RADIUS_OPTIONS = [
  { label: '1 km', value: 1000 },
  { label: '3 km', value: 3000 },
  { label: '5 km', value: 5000 },
  { label: '10 km', value: 10000 },
];

export const NearbyPlacesPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams();
  const {
    selectedLocation,
    setSelectedLocation,
    userLocation,
    locateUser,
    isLocating,
    isSaved,
    toggleSavePlace,
  } = useExplorer();

  const [anchor, setAnchor] = useState<LocationData | null>(selectedLocation ?? userLocation);
  const [category, setCategory] = useState<NearbyCategory>('all');
  const [radius, setRadius] = useState<number>(3000);
  const [places, setPlaces] = useState<NearbyPlace[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);

  // Check URL query params for lat/lon
  useEffect(() => {
    const latStr = searchParams.get('lat');
    const lonStr = searchParams.get('lon');
    const nameStr = searchParams.get('name');
    if (latStr && lonStr) {
      const lat = parseFloat(latStr);
      const lon = parseFloat(lonStr);
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        reverseGeocode(lat, lon).then((loc) => {
          const merged = { ...loc, name: nameStr || loc.name };
          setAnchor(merged);
          setSelectedLocation(merged, { recordRecent: false });
        });
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Fetch nearby POIs when anchor/category/radius changes
  useEffect(() => {
    if (!anchor) return;
    let active = true;
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    fetchNearbyPlaces(anchor.lat, anchor.lon, {
      category,
      radiusMeters: radius,
      signal: controller.signal,
    })
      .then((results) => {
        if (!active) return;
        setPlaces(results);
        setActiveId(results[0]?.id ?? null);
      })
      .catch((err) => {
        if (!active || (err as Error).name === 'AbortError') return;
        setError(
          (err as Error).message ||
            'Could not load nearby places from OpenStreetMap Overpass API.'
        );
        setPlaces([]);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [anchor?.lat, anchor?.lon, category, radius, reloadNonce]);

  const handleSelectAnchor = (loc: LocationData) => {
    setAnchor(loc);
    setSelectedLocation(loc);
    setSearchParams(
      { lat: loc.lat.toFixed(5), lon: loc.lon.toFixed(5), name: loc.name },
      { replace: true }
    );
  };

  const handleUseMyLocation = async () => {
    const loc = await locateUser();
    if (loc) handleSelectAnchor(loc);
  };

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-6 animate-fade-in">
      {/* Page Header */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#43D9C5]">
            Discover Surroundings
          </p>
          <h1 className="mt-1.5 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
            Nearby Places
          </h1>
          <p className="mt-1.5 text-sm text-[#94A3B8] max-w-xl">
            Explore real restaurants, tourist attractions, parks, museums, cafés, hotels, and
            historic landmarks powered by OpenStreetMap Overpass API.
          </p>
        </div>

        <div className="w-full lg:max-w-md flex flex-col sm:flex-row gap-2">
          <div className="flex-1">
            <GlobalSearchBar
              size="compact"
              showButton={false}
              placeholder="Search around any city or place..."
              value={anchor?.name ?? ''}
              onSelect={handleSelectAnchor}
            />
          </div>
          <button
            type="button"
            onClick={handleUseMyLocation}
            disabled={isLocating}
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl border border-[#43D9C5]/30 bg-[#43D9C5]/10 px-4 py-2.5 text-xs font-semibold text-[#43D9C5] transition hover:bg-[#43D9C5]/20 disabled:opacity-60"
          >
            <Navigation className={`h-3.5 w-3.5 ${isLocating ? 'animate-pulse' : ''}`} />
            {isLocating ? 'Locating...' : 'Near Me'}
          </button>
        </div>
      </div>

      {/* Category & Radius Filter Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {CATEGORIES.map(({ id, label, icon: Icon }) => {
            const active = category === id;
            const color = id === 'all' ? '#6C8CFF' : CATEGORY_COLORS[id];
            return (
              <button
                key={id}
                type="button"
                onClick={() => setCategory(id)}
                className={`inline-flex shrink-0 items-center gap-1.5 rounded-full border px-3.5 py-1.5 text-xs font-medium transition ${
                  active
                    ? 'border-white/20 bg-white/[0.12] text-[#F8FAFC] shadow-sm'
                    : 'border-white/[0.07] bg-white/[0.025] text-[#94A3B8] hover:border-white/15 hover:text-white'
                }`}
              >
                <span
                  className="h-2 w-2 rounded-full"
                  style={{ backgroundColor: active ? color : 'rgba(148,163,184,0.4)' }}
                />
                <Icon className="h-3.5 w-3.5" />
                {label}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <span className="text-[11px] uppercase tracking-wider text-[#64748B] mr-1">Radius</span>
          {RADIUS_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => setRadius(opt.value)}
              className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                radius === opt.value
                  ? 'bg-[#6C8CFF]/20 text-[#6C8CFF] border border-[#6C8CFF]/35'
                  : 'bg-white/[0.03] text-[#94A3B8] border border-white/[0.06] hover:text-white'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Main Content */}
      {!anchor ? (
        <EmptyState
          icon={Compass}
          title="Choose a location to explore nearby"
          description="Search for any destination worldwide or allow browser geolocation to discover attractions, dining, parks, and landmarks around you."
          action={
            <button
              type="button"
              onClick={handleUseMyLocation}
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6C8CFF] to-[#43D9C5] px-5 py-2.5 text-sm font-semibold text-[#080D19] hover:brightness-110 transition"
            >
              <Navigation className="h-4 w-4" /> Use My Current Location
            </button>
          }
        />
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* List column */}
          <div className="lg:col-span-5 space-y-3 lg:max-h-[640px] lg:overflow-y-auto lg:pr-1">
            {error && (
              <ErrorBanner
                title="Discovery request failed"
                message={error}
                onRetry={() => setReloadNonce((n) => n + 1)}
              />
            )}

            {loading ? (
              <PlaceListSkeleton count={5} />
            ) : places.length === 0 && !error ? (
              <EmptyState
                icon={MapPin}
                title="No places found in this radius"
                description={`Try expanding the search radius beyond ${radius / 1000} km or switching to "All Places".`}
              />
            ) : (
              <>
                <p className="text-xs text-[#94A3B8] px-1">
                  Showing <span className="font-semibold text-[#F8FAFC]">{places.length}</span>{' '}
                  places near <span className="text-[#CBD5E1]">{anchor.name}</span>
                </p>
                {places.map((place) => {
                  const color = CATEGORY_COLORS[place.nearbyCategory] || '#6C8CFF';
                  const active = activeId === place.id;
                  const saved = isSaved(place);

                  return (
                    <GlassCard
                      key={place.id}
                      onClick={() => setActiveId(place.id)}
                      className={`p-4 cursor-pointer transition-all ${
                        active
                          ? 'border-[#6C8CFF]/45 bg-[#141E32]/90 shadow-glow'
                          : 'hover:border-white/15 hover:bg-white/[0.04]'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span
                          className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                          style={{ backgroundColor: `${color}22`, color }}
                        >
                          <span
                            className="h-1.5 w-1.5 rounded-full"
                            style={{ backgroundColor: color }}
                          />
                          {place.nearbyCategory}
                        </span>
                        <span className="font-mono text-xs text-[#43D9C5]">
                          {formatDistance(place.distanceMeters)}
                        </span>
                      </div>

                      <h3 className="mt-2 font-display text-base font-semibold text-[#F8FAFC]">
                        {place.name}
                      </h3>
                      <p className="mt-0.5 text-xs text-[#94A3B8] line-clamp-2">{place.address}</p>

                      {place.cuisine && (
                        <p className="mt-1.5 text-[11px] text-[#CBD5E1] capitalize">
                          Cuisine: {place.cuisine.replace(/;/g, ', ').replace(/_/g, ' ')}
                        </p>
                      )}

                      <div className="mt-3 pt-3 border-t border-white/[0.06] flex items-center justify-between gap-2">
                        <Link
                          to={buildLocationQueryString(place)}
                          onClick={(e) => e.stopPropagation()}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#6C8CFF] hover:text-[#43D9C5] transition"
                        >
                          Details <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            toggleSavePlace(place);
                          }}
                          className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-[11px] font-medium transition ${
                            saved
                              ? 'bg-[#43D9C5]/15 text-[#43D9C5]'
                              : 'bg-white/[0.04] text-[#94A3B8] hover:text-white hover:bg-white/[0.08]'
                          }`}
                        >
                          {saved ? (
                            <>
                              <Check className="h-3 w-3" /> Saved
                            </>
                          ) : (
                            <>
                              <Bookmark className="h-3 w-3" /> Save
                            </>
                          )}
                        </button>
                      </div>
                    </GlassCard>
                  );
                })}
              </>
            )}
          </div>

          {/* Map column */}
          <div className="lg:col-span-7 lg:sticky lg:top-20">
            <InteractiveMap
              selectedLocation={anchor}
              userLocation={userLocation}
              nearbyPlaces={places}
              activeNearbyId={activeId}
              zoom={13}
              heightClass="h-[460px] lg:h-[640px]"
              onSelectNearby={(place) => setActiveId(place.id)}
            />
          </div>
        </div>
      )}
    </div>
  );
};
