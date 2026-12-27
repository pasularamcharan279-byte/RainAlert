import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  ArrowUpRight,
  Bookmark,
  Compass,
  Globe2,
  MapPin,
  Navigation,
  Route,
  Search,
  Sparkles,
} from 'lucide-react';
import { AnimatedGlobe } from '../components/ui/AnimatedGlobe';
import { GlobalSearchBar } from '../components/search/GlobalSearchBar';
import { InteractiveMap } from '../components/map/InteractiveMap';
import { GlassCard } from '../components/ui/GlassCard';
import { useExplorer } from '../context/ExplorerContext';
import { LocationData } from '../types/location';
import { reverseGeocode } from '../services/geocoding';
import { buildLocationQueryString, formatCoord } from '../utils/format';

const QUICK_DESTINATIONS: Array<{
  label: string;
  country: string;
  tag: string;
  lat: number;
  lon: number;
}> = [
  { label: 'Kyoto', country: 'Japan', tag: 'Heritage', lat: 35.0116, lon: 135.7681 },
  { label: 'Reykjavik', country: 'Iceland', tag: 'Nature', lat: 64.1466, lon: -21.9426 },
  { label: 'Zurich', country: 'Switzerland', tag: 'Alpine', lat: 47.3769, lon: 8.5417 },
  { label: 'Lisbon', country: 'Portugal', tag: 'Coastal', lat: 38.7223, lon: -9.1393 },
  { label: 'New York', country: 'United States', tag: 'Metropolis', lat: 40.7128, lon: -74.006 },
  { label: 'Cape Town', country: 'South Africa', tag: 'Scenic', lat: -33.9249, lon: 18.4241 },
];

const CAPABILITIES = [
  {
    icon: Search,
    title: 'Global Geocoding Search',
    description:
      'Type any city, country, street address, or landmark worldwide for real-time structured autocomplete powered by OpenStreetMap.',
    accent: 'text-[#6C8CFF]',
    bg: 'from-[#6C8CFF]/15 to-transparent',
    to: '/explore',
  },
  {
    icon: Compass,
    title: 'Nearby Place Discovery',
    description:
      'Uncover real restaurants, museums, parks, hotels, cafés, and historic landmarks around any coordinate via the Overpass API.',
    accent: 'text-[#43D9C5]',
    bg: 'from-[#43D9C5]/15 to-transparent',
    to: '/nearby',
  },
  {
    icon: Route,
    title: 'Turn-by-Turn Routing',
    description:
      'Plot routes between any two destinations on the map with live distance, travel time estimates, and maneuver steps.',
    accent: 'text-[#6C8CFF]',
    bg: 'from-[#6C8CFF]/15 to-transparent',
    to: '/explore?panel=directions',
  },
  {
    icon: Bookmark,
    title: 'Personal Atlas Storage',
    description:
      'Bookmark favourite places with custom notes and collections — persisted privately on your device with instant export.',
    accent: 'text-[#43D9C5]',
    bg: 'from-[#43D9C5]/15 to-transparent',
    to: '/saved',
  },
];

export const HomePage: React.FC = () => {
  const { selectedLocation, setSelectedLocation, userLocation, locateUser, isLocating, pushToast } =
    useExplorer();
  const [mapPinLoading, setMapPinLoading] = useState(false);
  const navigate = useNavigate();

  const handleSelectSearch = (loc: LocationData) => {
    setSelectedLocation(loc);
    const mapSection = document.getElementById('interactive-map-section');
    if (mapSection) {
      mapSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
  };

  const handleQuickExplore = async (item: (typeof QUICK_DESTINATIONS)[number]) => {
    setMapPinLoading(true);
    try {
      const realLoc = await reverseGeocode(item.lat, item.lon);
      setSelectedLocation({
        ...realLoc,
        name: realLoc.city || item.label,
      });
      const mapSection = document.getElementById('interactive-map-section');
      if (mapSection) {
        mapSection.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
    } catch {
      pushToast({ title: 'Could not load destination', variant: 'error' });
    } finally {
      setMapPinLoading(false);
    }
  };

  const handleMapClick = async (lat: number, lon: number) => {
    setMapPinLoading(true);
    try {
      const loc = await reverseGeocode(lat, lon);
      setSelectedLocation(loc);
    } finally {
      setMapPinLoading(false);
    }
  };

  return (
    <div className="relative overflow-x-clip">
      {/* Ambient Hero Background */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-[820px] overflow-hidden">
        <div className="ambient-grid absolute inset-0 opacity-60 [mask-image:radial-gradient(ellipse_at_center,black_25%,transparent_75%)]" />
        <div className="absolute -top-40 left-1/2 -translate-x-1/2 h-[560px] w-[960px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(108,140,255,0.16),rgba(67,217,197,0.05)_45%,transparent_70%)] blur-2xl" />
      </div>

      {/* HERO SECTION */}
      <section className="relative z-30 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pt-16 sm:pt-24 pb-20 sm:pb-28">
        <div className="grid grid-cols-1 lg:grid-cols-12 items-center gap-12">
          {/* Left Hero Copy + Search */}
          <div className="lg:col-span-7 relative z-20 animate-fade-up">
            <div className="inline-flex items-center gap-2 rounded-full border border-white/[0.1] bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-[#CBD5E1] backdrop-blur-md">
              <Sparkles className="h-3.5 w-3.5 text-[#43D9C5]" />
              <span>OpenStreetMap · Live Global Discovery</span>
            </div>

            <h1 className="mt-6 font-display text-4xl sm:text-5xl lg:text-[62px] font-bold tracking-[-0.03em] leading-[1.05] text-[#F8FAFC]">
              The World,{' '}
              <span className="text-gradient">Within Your Reach.</span>
            </h1>

            <p className="mt-5 max-w-xl text-base sm:text-lg text-[#94A3B8] leading-relaxed">
              Discover places, explore destinations and navigate the world from one beautiful
              platform.
            </p>

            {/* Primary Global Search Bar */}
            <div className="mt-9 max-w-2xl">
              <GlobalSearchBar
                size="hero"
                placeholder="Search any city, country, landmark or address..."
                buttonLabel="Explore"
                onSelect={handleSelectSearch}
              />
            </div>

            {/* Quick jump chips */}
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <span className="text-xs text-[#64748B] mr-1">Try exploring:</span>
              {QUICK_DESTINATIONS.slice(0, 4).map((dest) => (
                <button
                  key={dest.label}
                  type="button"
                  onClick={() => handleQuickExplore(dest)}
                  className="inline-flex items-center gap-1.5 rounded-full border border-white/[0.08] bg-white/[0.03] px-3 py-1 text-xs font-medium text-[#CBD5E1] transition hover:border-[#6C8CFF]/40 hover:bg-[#6C8CFF]/10 hover:text-white"
                >
                  <MapPin className="h-3 w-3 text-[#6C8CFF]" />
                  {dest.label}
                </button>
              ))}
              <button
                type="button"
                onClick={async () => {
                  const loc = await locateUser();
                  if (loc) handleSelectSearch(loc);
                }}
                disabled={isLocating}
                className="inline-flex items-center gap-1.5 rounded-full border border-[#43D9C5]/25 bg-[#43D9C5]/10 px-3 py-1 text-xs font-medium text-[#43D9C5] transition hover:bg-[#43D9C5]/20"
              >
                <Navigation className={`h-3 w-3 ${isLocating ? 'animate-pulse' : ''}`} />
                {isLocating ? 'Locating...' : 'Near me'}
              </button>
            </div>

            {/* Minimal stats strip */}
            <div className="mt-10 grid grid-cols-3 max-w-md gap-6 border-t border-white/[0.07] pt-6">
              <div>
                <p className="font-display text-lg sm:text-xl font-bold text-[#F8FAFC]">Global</p>
                <p className="text-xs text-[#94A3B8]">Worldwide coverage</p>
              </div>
              <div>
                <p className="font-display text-lg sm:text-xl font-bold text-[#F8FAFC]">4 Styles</p>
                <p className="text-xs text-[#94A3B8]">Interactive map layers</p>
              </div>
              <div>
                <p className="font-display text-lg sm:text-xl font-bold text-[#F8FAFC]">Real-Time</p>
                <p className="text-xs text-[#94A3B8]">Geocoding &amp; routing</p>
              </div>
            </div>
          </div>

          {/* Right Animated 3D Globe */}
          <div className="lg:col-span-5 relative flex items-center justify-center">
            <div className="relative h-[340px] w-[340px] sm:h-[440px] sm:w-[440px] lg:h-[480px] lg:w-[480px]">
              <AnimatedGlobe className="h-full w-full" />
              {/* Subtle floating telemetry chip */}
              <div className="hidden sm:flex items-center gap-2.5 absolute bottom-8 left-2 rounded-xl glass-panel-strong px-3.5 py-2.5 animate-fade-in">
                <span className="relative flex h-2.5 w-2.5">
                  <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#43D9C5] opacity-70" />
                  <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#43D9C5]" />
                </span>
                <div>
                  <p className="text-[10px] uppercase tracking-wider text-[#94A3B8]">
                    {selectedLocation ? 'Active Target' : 'Live Atlas'}
                  </p>
                  <p className="font-mono text-xs text-[#F8FAFC]">
                    {selectedLocation
                      ? `${formatCoord(selectedLocation.lat, 'lat', 2)}, ${formatCoord(selectedLocation.lon, 'lon', 2)}`
                      : 'OSM · Photon · OSRM'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* FULL-WIDTH INTERACTIVE MAP SECTION */}
      <section
        id="interactive-map-section"
        className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12 sm:py-16"
      >
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6C8CFF]">
              Interactive Atlas
            </p>
            <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
              Explore the map in real time
            </h2>
            <p className="mt-1 text-sm text-[#94A3B8]">
              Search above or click anywhere on the map to inspect coordinates and address details.
            </p>
          </div>
          <Link
            to="/explore"
            className="inline-flex items-center gap-2 rounded-xl glass-button px-4 py-2.5 text-sm font-medium text-[#F8FAFC] self-start sm:self-auto"
          >
            Open Fullscreen Map <ArrowUpRight className="h-4 w-4 text-[#6C8CFF]" />
          </Link>
        </div>

        <div className="relative">
          <InteractiveMap
            selectedLocation={selectedLocation}
            userLocation={userLocation}
            heightClass="h-[460px] sm:h-[560px]"
            onMapClick={handleMapClick}
          />

          {/* Selected Location Floating Pill */}
          {(selectedLocation || mapPinLoading) && (
            <div className="mt-4 sm:mt-0 sm:absolute sm:left-4 sm:bottom-4 z-[500] sm:max-w-sm w-full">
              <div className="glass-panel-strong rounded-2xl p-4 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#43D9C5]">
                    {mapPinLoading ? 'Resolving coordinates...' : 'Pinned Location'}
                  </p>
                  {selectedLocation && (
                    <>
                      <p className="mt-0.5 truncate font-display text-base font-bold text-[#F8FAFC]">
                        {selectedLocation.name}
                      </p>
                      <p className="mt-0.5 line-clamp-2 text-xs text-[#94A3B8]">
                        {selectedLocation.address}
                      </p>
                      <div className="mt-3 flex flex-wrap items-center gap-2">
                        <Link
                          to={buildLocationQueryString(selectedLocation)}
                          className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-[#6C8CFF] to-[#43D9C5] px-3 py-1.5 text-xs font-semibold text-[#080D19] hover:brightness-110 transition"
                        >
                          Details <ArrowUpRight className="h-3.5 w-3.5" />
                        </Link>
                        <button
                          type="button"
                          onClick={() =>
                            navigate(
                              `/nearby?lat=${selectedLocation.lat.toFixed(5)}&lon=${selectedLocation.lon.toFixed(5)}&name=${encodeURIComponent(selectedLocation.name)}`
                            )
                          }
                          className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/[0.05] px-3 py-1.5 text-xs font-medium text-[#E2E8F0] hover:bg-white/10 transition"
                        >
                          Nearby Places
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      </section>

      {/* CURATED JUMP-IN DESTINATIONS */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-14 sm:py-20">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#43D9C5]">
              Featured Coordinates
            </p>
            <h2 className="mt-1.5 font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#F8FAFC]">
              Jump to iconic destinations
            </h2>
          </div>
          <p className="text-xs text-[#94A3B8]">
            Select any coordinate to fetch live geographic metadata.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {QUICK_DESTINATIONS.map((dest) => (
            <button
              key={dest.label}
              type="button"
              onClick={() => handleQuickExplore(dest)}
              className="group text-left rounded-2xl glass-panel p-5 transition-all duration-300 hover:border-[#6C8CFF]/35 hover:bg-[#141E31]/80 hover:-translate-y-0.5 hover:shadow-glow"
            >
              <div className="flex items-start justify-between">
                <span className="inline-flex items-center rounded-full border border-white/[0.08] bg-white/[0.04] px-2.5 py-0.5 text-[10px] font-medium uppercase tracking-wider text-[#94A3B8]">
                  {dest.tag}
                </span>
                <ArrowUpRight className="h-4 w-4 text-[#64748B] transition-all group-hover:text-[#43D9C5] group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </div>
              <h3 className="mt-4 font-display text-xl font-bold text-[#F8FAFC]">
                {dest.label}
              </h3>
              <p className="text-sm text-[#94A3B8]">{dest.country}</p>
              <p className="mt-4 pt-3 border-t border-white/[0.06] font-mono text-[11px] text-[#64748B]">
                {formatCoord(dest.lat, 'lat', 3)} · {formatCoord(dest.lon, 'lon', 3)}
              </p>
            </button>
          ))}
        </div>
      </section>

      {/* PLATFORM CAPABILITIES */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 pb-24 pt-6">
        <div className="text-center max-w-2xl mx-auto mb-12">
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-[#6C8CFF]">
            Built for Discovery
          </p>
          <h2 className="mt-2 font-display text-3xl sm:text-4xl font-bold tracking-tight text-[#F8FAFC]">
            Precision geography, effortlessly designed.
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {CAPABILITIES.map(({ icon: Icon, title, description, accent, bg, to }) => (
            <Link key={title} to={to} className="group">
              <GlassCard interactive className="h-full p-6 sm:p-7 relative overflow-hidden">
                <div
                  className={`pointer-events-none absolute -top-20 -right-20 h-48 w-48 rounded-full bg-gradient-to-br ${bg} blur-2xl opacity-70 transition-opacity group-hover:opacity-100`}
                />
                <div
                  className={`inline-flex h-11 w-11 items-center justify-center rounded-xl border border-white/[0.1] bg-white/[0.04] ${accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="mt-5 font-display text-xl font-semibold text-[#F8FAFC] flex items-center justify-between gap-2">
                  {title}
                  <ArrowRight className="h-4 w-4 text-[#64748B] transition-transform group-hover:translate-x-1 group-hover:text-white" />
                </h3>
                <p className="mt-2 text-sm text-[#94A3B8] leading-relaxed">{description}</p>
              </GlassCard>
            </Link>
          ))}
        </div>

        {/* Bottom CTA Strip */}
        <div className="mt-14 rounded-3xl border border-white/[0.08] bg-gradient-to-r from-[#101827] via-[#131F38] to-[#0D1A2B] p-8 sm:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4">
            <div className="hidden sm:flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-[#6C8CFF]/25 to-[#43D9C5]/20 border border-white/10">
              <Globe2 className="h-6 w-6 text-[#43D9C5]" />
            </div>
            <div>
              <h3 className="font-display text-2xl font-bold text-[#F8FAFC]">
                Ready to chart your next destination?
              </h3>
              <p className="mt-1 text-sm text-[#94A3B8]">
                Open the interactive map workspace with search, layers, nearby POIs, and routing.
              </p>
            </div>
          </div>
          <Link
            to="/explore"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#6C8CFF] to-[#43D9C5] px-6 py-3 text-sm font-semibold text-[#080D19] transition hover:brightness-110 hover:shadow-glow"
          >
            Launch Explore Map <ArrowUpRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
};
