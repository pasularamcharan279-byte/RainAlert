import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowUpRight,
  Bookmark,
  Check,
  Clock,
  Cloud,
  CloudFog,
  CloudLightning,
  CloudMoon,
  CloudRain,
  CloudSnow,
  CloudSun,
  Compass,
  Copy,
  Droplets,
  Globe2,
  MapPin,
  Moon,
  RefreshCw,
  Route,
  Share2,
  Sun,
  Wind,
} from 'lucide-react';
import { useExplorer } from '../context/ExplorerContext';
import { reverseGeocode, searchLocations } from '../services/geocoding';
import { fetchLocalWeather } from '../services/weather';
import { fetchNearbyPlaces } from '../services/nearby';
import { LocationData, NearbyPlace, WeatherSummary } from '../types/location';
import { InteractiveMap } from '../components/map/InteractiveMap';
import { GlassCard } from '../components/ui/GlassCard';
import { LoadingSkeleton, PlaceListSkeleton } from '../components/ui/LoadingSkeleton';
import { ErrorBanner } from '../components/ui/ErrorBanner';
import {
  buildLocationQueryString,
  countryCodeToFlag,
  formatCategoryLabel,
  formatCoord,
  formatDMS,
  formatDistance,
} from '../utils/format';

export const LocationDetailsPage: React.FC = () => {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const {
    selectedLocation,
    setSelectedLocation,
    isSaved,
    toggleSavePlace,
    setRouteDestination,
    pushToast,
  } = useExplorer();

  const [location, setLocation] = useState<LocationData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [weather, setWeather] = useState<WeatherSummary | null>(null);
  const [weatherLoading, setWeatherLoading] = useState(false);
  const [weatherNonce, setWeatherNonce] = useState(0);
  const [unit, setUnit] = useState<'C' | 'F'>('C');
  const [nearby, setNearby] = useState<NearbyPlace[]>([]);
  const [nearbyLoading, setNearbyLoading] = useState(false);

  const latParam = searchParams.get('lat');
  const lonParam = searchParams.get('lon');
  const nameParam = searchParams.get('name');

  useEffect(() => {
    let active = true;
    const controller = new AbortController();

    async function load() {
      setLoading(true);
      setError(null);
      try {
        if (latParam && lonParam) {
          const lat = parseFloat(latParam);
          const lon = parseFloat(lonParam);
          if (!Number.isFinite(lat) || !Number.isFinite(lon)) {
            throw new Error('Invalid geographic coordinates provided.');
          }
          const data = await reverseGeocode(lat, lon, controller.signal);
          if (!active) return;
          const merged: LocationData = {
            ...data,
            name: nameParam || data.name,
          };
          setLocation(merged);
          setSelectedLocation(merged, { recordRecent: true });
        } else if (nameParam) {
          const results = await searchLocations(nameParam, {
            limit: 1,
            signal: controller.signal,
          });
          if (!active) return;
          if (!results.length) throw new Error(`Could not find location "${nameParam}".`);
          setLocation(results[0]);
          setSelectedLocation(results[0], { recordRecent: true });
        } else if (selectedLocation) {
          setLocation(selectedLocation);
        } else {
          setLocation(null);
        }
      } catch (err) {
        if (!active || (err as Error).name === 'AbortError') return;
        setError((err as Error).message || 'Failed to load location details.');
      } finally {
        if (active) setLoading(false);
      }
    }

    load();
    return () => {
      active = false;
      controller.abort();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [latParam, lonParam, nameParam]);

  // Load live weather when location changes or user clicks refresh
  useEffect(() => {
    if (!location) return;
    let active = true;
    const controller = new AbortController();

    setWeatherLoading(true);
    fetchLocalWeather(location.lat, location.lon, controller.signal)
      .then((w) => {
        if (active) setWeather(w);
      })
      .finally(() => {
        if (active) setWeatherLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [location?.lat, location?.lon, weatherNonce]);

  // Clear stale weather & load top nearby highlights when location changes
  useEffect(() => {
    if (!location) return;
    let active = true;
    const controller = new AbortController();
    setWeather(null);

    setNearbyLoading(true);
    fetchNearbyPlaces(location.lat, location.lon, {
      category: 'all',
      radiusMeters: 2500,
      signal: controller.signal,
    })
      .then((items) => {
        if (active) setNearby(items.slice(0, 6));
      })
      .catch(() => {
        if (active) setNearby([]);
      })
      .finally(() => {
        if (active) setNearbyLoading(false);
      });

    return () => {
      active = false;
      controller.abort();
    };
  }, [location?.lat, location?.lon]);

  const handleCopy = async (text: string, label: string) => {
    try {
      await navigator.clipboard.writeText(text);
      pushToast({ title: `${label} copied`, description: text, variant: 'success' });
    } catch {
      pushToast({ title: 'Copy failed', variant: 'error' });
    }
  };

  const handleShare = async () => {
    if (!location) return;
    const url = `${window.location.origin}${buildLocationQueryString(location)}`;
    if (navigator.share) {
      try {
        await navigator.share({ title: location.name, text: location.address, url });
        return;
      } catch {
        // Fallback to copy
      }
    }
    handleCopy(url, 'Share link');
  };

  if (loading) {
    return (
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <LoadingSkeleton className="h-8 w-40" />
        <LoadingSkeleton className="h-14 w-2/3" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <LoadingSkeleton className="lg:col-span-5 h-96 rounded-2xl" />
          <LoadingSkeleton className="lg:col-span-7 h-96 rounded-2xl" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mx-auto max-w-3xl px-4 sm:px-6 py-16">
        <ErrorBanner title="Location unavailable" message={error} />
        <Link
          to="/explore"
          className="mt-6 inline-flex items-center gap-2 text-sm text-[#6C8CFF] hover:underline"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Explore Map
        </Link>
      </div>
    );
  }

  if (!location) {
    return (
      <div className="mx-auto max-w-2xl px-4 sm:px-6 py-24 text-center">
        <Globe2 className="mx-auto h-12 w-12 text-[#6C8CFF]" />
        <h1 className="mt-4 font-display text-2xl font-bold text-[#F8FAFC]">
          No location selected
        </h1>
        <p className="mt-2 text-sm text-[#94A3B8]">
          Search for any city, country, landmark, or address to inspect detailed geographical data.
        </p>
        <Link
          to="/explore"
          className="mt-6 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6C8CFF] to-[#43D9C5] px-5 py-2.5 text-sm font-semibold text-[#080D19]"
        >
          Open Explore Map
        </Link>
      </div>
    );
  }

  const saved = isSaved(location);

  const INFO_CARDS = [
    { label: 'Country', value: location.country ? `${countryCodeToFlag(location.countryCode)} ${location.country}` : '—' },
    { label: 'State / Region', value: location.state || '—' },
    { label: 'City / Locality', value: location.city || '—' },
    { label: 'Postal Code', value: location.postcode || '—' },
    { label: 'Latitude', value: `${location.lat.toFixed(6)}°`, sub: formatDMS(location.lat, 'lat'), mono: true },
    { label: 'Longitude', value: `${location.lon.toFixed(6)}°`, sub: formatDMS(location.lon, 'lon'), mono: true },
  ];

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 animate-fade-in">
      {/* Breadcrumb / back */}
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-xs font-medium text-[#94A3B8] hover:text-white transition"
      >
        <ArrowLeft className="h-3.5 w-3.5" /> Back
      </button>

      {/* Header Hero */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6 pb-6 border-b border-white/[0.07]">
        <div className="space-y-3 min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            {location.type && (
              <span className="inline-flex items-center rounded-full border border-[#6C8CFF]/30 bg-[#6C8CFF]/15 px-3 py-0.5 text-[11px] font-semibold uppercase tracking-wider text-[#6C8CFF]">
                {formatCategoryLabel(location.type)}
              </span>
            )}
            <span className="inline-flex items-center rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-0.5 font-mono text-[11px] text-[#94A3B8]">
              {formatCoord(location.lat, 'lat', 4)} · {formatCoord(location.lon, 'lon', 4)}
            </span>
          </div>
          <h1 className="font-display text-3xl sm:text-5xl font-bold tracking-tight text-[#F8FAFC]">
            {location.name}
          </h1>
          <p className="flex items-start gap-2 text-sm sm:text-base text-[#94A3B8] max-w-3xl">
            <MapPin className="h-4.5 w-4.5 shrink-0 mt-0.5 text-[#43D9C5]" />
            <span>{location.displayName || location.address}</span>
          </p>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => toggleSavePlace(location)}
            className={`inline-flex items-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-medium transition ${
              saved
                ? 'border-[#43D9C5]/35 bg-[#43D9C5]/15 text-[#43D9C5]'
                : 'glass-button text-[#F8FAFC]'
            }`}
          >
            {saved ? <Check className="h-4 w-4" /> : <Bookmark className="h-4 w-4" />}
            {saved ? 'Saved' : 'Save Place'}
          </button>

          <button
            type="button"
            onClick={() => {
              setRouteDestination(location);
              navigate('/explore?panel=directions');
            }}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-[#6C8CFF] to-[#43D9C5] px-4 py-2.5 text-sm font-semibold text-[#080D19] transition hover:brightness-110"
          >
            <Route className="h-4 w-4" /> Directions
          </button>

          <button
            type="button"
            onClick={handleShare}
            aria-label="Share location"
            className="inline-flex items-center gap-2 rounded-xl glass-button px-3.5 py-2.5 text-sm text-[#CBD5E1]"
          >
            <Share2 className="h-4 w-4" />
          </button>
        </div>
      </div>

      {/* Main Split: Details + Embedded Map */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5 space-y-5">
          {/* Structured Geography Grid */}
          <GlassCard className="p-5 sm:p-6">
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                Geographical Profile
              </h2>
              <button
                type="button"
                onClick={() =>
                  handleCopy(
                    `${location.lat.toFixed(6)}, ${location.lon.toFixed(6)}`,
                    'Coordinates'
                  )
                }
                className="inline-flex items-center gap-1.5 text-xs text-[#6C8CFF] hover:text-[#43D9C5] transition"
              >
                <Copy className="h-3.5 w-3.5" /> Copy coords
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {INFO_CARDS.map((card) => (
                <div
                  key={card.label}
                  className="rounded-xl border border-white/[0.06] bg-white/[0.025] p-3.5"
                >
                  <p className="text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
                    {card.label}
                  </p>
                  <p
                    className={`mt-1 text-sm font-semibold text-[#F8FAFC] break-words ${
                      card.mono ? 'font-mono text-[13px]' : ''
                    }`}
                  >
                    {card.value}
                  </p>
                  {card.sub && (
                    <p className="mt-0.5 font-mono text-[10px] text-[#94A3B8]">{card.sub}</p>
                  )}
                </div>
              ))}
            </div>

            <div className="mt-4 pt-4 border-t border-white/[0.06]">
              <p className="text-[10px] font-medium uppercase tracking-wider text-[#64748B]">
                Complete Address
              </p>
              <p className="mt-1 text-xs text-[#CBD5E1] leading-relaxed">
                {location.address || location.displayName}
              </p>
            </div>
          </GlassCard>

          {/* Live Conditions & Timezone Glance */}
          {weatherLoading && !weather && (
            <GlassCard className="p-5 sm:p-6 space-y-3">
              <LoadingSkeleton className="h-5 w-40" />
              <LoadingSkeleton className="h-10 w-24" />
              <LoadingSkeleton className="h-3 w-48" />
            </GlassCard>
          )}
          {weather && (() => {
            const code = weather.weatherCode;
            const WeatherIcon =
              code >= 95
                ? CloudLightning
                : code >= 71 && code <= 86
                  ? CloudSnow
                  : code >= 51 && code <= 67
                    ? CloudRain
                    : code === 45 || code === 48
                      ? CloudFog
                      : code === 3
                        ? Cloud
                        : code === 1 || code === 2
                          ? weather.isDay
                            ? CloudSun
                            : CloudMoon
                          : weather.isDay
                            ? Sun
                            : Moon;
            const toDisplay = (c: number) =>
              unit === 'F' ? Math.round((c * 9) / 5 + 32) : c;

            return (
              <GlassCard className="p-5 sm:p-6">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <WeatherIcon className="h-4.5 w-4.5 text-[#43D9C5]" />
                    <h2 className="font-display text-base font-semibold text-[#F8FAFC]">
                      Current Conditions
                    </h2>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setWeatherNonce((n) => n + 1)}
                      disabled={weatherLoading}
                      aria-label="Refresh weather"
                      title="Refresh weather"
                      className="rounded-lg border border-white/[0.08] bg-white/[0.04] p-1 text-[#94A3B8] hover:border-[#43D9C5]/40 hover:text-[#43D9C5] transition disabled:opacity-50"
                    >
                      <RefreshCw className={`h-3 w-3 ${weatherLoading ? 'animate-spin' : ''}`} />
                    </button>
                    <button
                      type="button"
                      onClick={() => setUnit((u) => (u === 'C' ? 'F' : 'C'))}
                      aria-label="Toggle temperature unit"
                      className="rounded-lg border border-white/[0.08] bg-white/[0.04] px-2 py-0.5 font-mono text-[11px] text-[#CBD5E1] hover:border-[#6C8CFF]/40 hover:text-white transition"
                    >
                      °{unit}
                    </button>
                    {weather.localTime && (
                      <span className="inline-flex items-center gap-1 font-mono text-xs text-[#94A3B8]">
                        <Clock className="h-3.5 w-3.5" /> {weather.localTime}
                      </span>
                    )}
                  </div>
                </div>

                <div className="flex items-baseline justify-between gap-4">
                  <div>
                    <span className="font-display text-4xl font-bold text-[#F8FAFC]">
                      {toDisplay(weather.temperature)}°{unit}
                    </span>
                    <p className="mt-0.5 text-sm text-[#94A3B8]">{weather.condition}</p>
                    {weather.feelsLike !== undefined && (
                      <p className="mt-0.5 text-xs text-[#64748B]">
                        Feels like {toDisplay(weather.feelsLike)}°{unit}
                      </p>
                    )}
                  </div>
                  <div className="space-y-1.5 text-xs text-[#CBD5E1]">
                    <div className="flex items-center gap-2">
                      <Droplets className="h-3.5 w-3.5 text-[#6C8CFF]" />
                      <span>{weather.humidity}% humidity</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <Wind className="h-3.5 w-3.5 text-[#43D9C5]" />
                      <span>{weather.windSpeed} km/h wind</span>
                    </div>
                  </div>
                </div>
                <p className="mt-3 pt-3 border-t border-white/[0.06] text-[10px] text-[#64748B]">
                  {weather.timezone}
                  {weather.observedAt ? ` · Updated ${weather.observedAt}` : ''}
                  {weather.source ? ` · ${weather.source}` : ''}
                </p>
              </GlassCard>
            );
          })()}
        </div>

        {/* Interactive Map */}
        <div className="lg:col-span-7">
          <InteractiveMap
            selectedLocation={location}
            nearbyPlaces={nearby}
            zoom={13}
            heightClass="h-[420px] lg:h-full lg:min-h-[500px]"
          />
        </div>
      </div>

      {/* Nearby Highlights */}
      <section className="pt-4">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-3 mb-5">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#43D9C5]">
              Within 2.5 km
            </p>
            <h2 className="mt-1 font-display text-2xl font-bold text-[#F8FAFC]">
              Nearby places to discover
            </h2>
          </div>
          <Link
            to={`/nearby?lat=${location.lat.toFixed(5)}&lon=${location.lon.toFixed(5)}&name=${encodeURIComponent(location.name)}`}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[#6C8CFF] hover:text-[#43D9C5] transition"
          >
            Explore all nearby <Compass className="h-4 w-4" />
          </Link>
        </div>

        {nearbyLoading ? (
          <PlaceListSkeleton count={3} />
        ) : nearby.length === 0 ? (
          <GlassCard className="p-8 text-center text-sm text-[#94A3B8]">
            No nearby attractions returned for this area yet. Try expanding the search radius on the
            Nearby Places page.
          </GlassCard>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {nearby.map((place) => (
              <Link key={place.id} to={buildLocationQueryString(place)} className="group">
                <GlassCard interactive className="p-4 h-full flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="rounded-full bg-white/[0.05] border border-white/[0.08] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#94A3B8]">
                        {place.nearbyCategory}
                      </span>
                      <span className="font-mono text-[11px] text-[#43D9C5]">
                        {formatDistance(place.distanceMeters)}
                      </span>
                    </div>
                    <h3 className="mt-3 font-display text-base font-semibold text-[#F8FAFC] group-hover:text-[#6C8CFF] transition">
                      {place.name}
                    </h3>
                    <p className="mt-1 text-xs text-[#94A3B8] line-clamp-2">{place.address}</p>
                  </div>
                  <div className="mt-4 inline-flex items-center gap-1 text-xs font-medium text-[#CBD5E1] group-hover:text-white">
                    Inspect <ArrowUpRight className="h-3.5 w-3.5" />
                  </div>
                </GlassCard>
              </Link>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
