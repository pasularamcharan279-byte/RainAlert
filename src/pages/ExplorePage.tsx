import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Compass, Loader2, Route, Search } from 'lucide-react';
import { InteractiveMap } from '../components/map/InteractiveMap';
import { GlobalSearchBar } from '../components/search/GlobalSearchBar';
import { LocationSummaryPanel } from '../components/location/LocationSummaryPanel';
import { DirectionsPanel } from '../components/directions/DirectionsPanel';
import { useExplorer } from '../context/ExplorerContext';
import { LocationData } from '../types/location';
import { reverseGeocode } from '../services/geocoding';

type SideTab = 'search' | 'directions';

export const ExplorePage: React.FC = () => {
  const {
    selectedLocation,
    setSelectedLocation,
    userLocation,
    activeRoute,
    setActiveRoute,
    setRouteDestination,
  } = useExplorer();

  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab: SideTab =
    searchParams.get('panel') === 'directions' ? 'directions' : 'search';
  const [activeTab, setActiveTab] = useState<SideTab>(initialTab);
  const [resolvingClick, setResolvingClick] = useState(false);

  // Sync URL query lat/lon if navigated directly with coordinates
  useEffect(() => {
    const panel = searchParams.get('panel');
    if (panel === 'directions') setActiveTab('directions');

    const latStr = searchParams.get('lat');
    const lonStr = searchParams.get('lon');
    if (latStr && lonStr) {
      const lat = parseFloat(latStr);
      const lon = parseFloat(lonStr);
      if (Number.isFinite(lat) && Number.isFinite(lon)) {
        if (
          !selectedLocation ||
          Math.abs(selectedLocation.lat - lat) > 0.001 ||
          Math.abs(selectedLocation.lon - lon) > 0.001
        ) {
          reverseGeocode(lat, lon).then((loc) => setSelectedLocation(loc, { recordRecent: false }));
        }
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleSelect = (loc: LocationData) => {
    setActiveRoute(null);
    setSelectedLocation(loc);
    setSearchParams({ lat: loc.lat.toFixed(5), lon: loc.lon.toFixed(5) }, { replace: true });
  };

  const handleMapClick = async (lat: number, lon: number) => {
    if (activeTab === 'directions') return;
    setResolvingClick(true);
    try {
      const loc = await reverseGeocode(lat, lon);
      setActiveRoute(null);
      setSelectedLocation(loc);
    } finally {
      setResolvingClick(false);
    }
  };

  const handleDirectionsTo = (loc: LocationData) => {
    setRouteDestination(loc);
    setActiveTab('directions');
    setSearchParams({ panel: 'directions' }, { replace: true });
  };

  return (
    <div className="relative flex flex-col lg:flex-row lg:h-[calc(100vh-4rem)] min-h-[calc(100vh-4rem)]">
      {/* Left Floating Studio Panel */}
      <aside className="w-full lg:w-[400px] xl:w-[420px] shrink-0 border-b lg:border-b-0 lg:border-r border-white/[0.07] bg-[#080D19]/95 backdrop-blur-xl flex flex-col lg:overflow-y-auto z-20">
        <div className="p-4 sm:p-5 space-y-4">
          {/* Header & Tab Switcher */}
          <div className="flex items-center justify-between gap-2">
            <div>
              <h1 className="font-display text-lg font-bold text-[#F8FAFC]">Explore Map</h1>
              <p className="text-xs text-[#94A3B8]">Click anywhere on the map to inspect</p>
            </div>
            {resolvingClick && (
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#6C8CFF]/15 border border-[#6C8CFF]/30 px-2.5 py-1 text-[11px] text-[#6C8CFF]">
                <Loader2 className="h-3 w-3 animate-spin" /> Pinning...
              </span>
            )}
          </div>

          <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-white/[0.03] p-1 border border-white/[0.06]">
            <button
              type="button"
              onClick={() => {
                setActiveTab('search');
                setSearchParams({}, { replace: true });
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium transition ${
                activeTab === 'search'
                  ? 'bg-[#6C8CFF]/20 text-[#F8FAFC] border border-[#6C8CFF]/35'
                  : 'text-[#94A3B8] hover:text-white border border-transparent'
              }`}
            >
              <Search className="h-3.5 w-3.5" /> Search &amp; Inspect
            </button>
            <button
              type="button"
              onClick={() => {
                setActiveTab('directions');
                setSearchParams({ panel: 'directions' }, { replace: true });
              }}
              className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-medium transition ${
                activeTab === 'directions'
                  ? 'bg-[#43D9C5]/20 text-[#F8FAFC] border border-[#43D9C5]/35'
                  : 'text-[#94A3B8] hover:text-white border border-transparent'
              }`}
            >
              <Route className="h-3.5 w-3.5" /> Directions
            </button>
          </div>

          {activeTab === 'search' ? (
            <div className="space-y-4">
              <GlobalSearchBar
                size="compact"
                showButton={false}
                placeholder="Search city, landmark or address..."
                onSelect={handleSelect}
              />

              {selectedLocation ? (
                <LocationSummaryPanel
                  location={selectedLocation}
                  onClose={() => setSelectedLocation(null)}
                  onDirectionsTo={handleDirectionsTo}
                />
              ) : (
                <div className="rounded-2xl border border-dashed border-white/[0.1] bg-white/[0.02] p-6 text-center">
                  <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-2xl bg-[#6C8CFF]/10 text-[#6C8CFF]">
                    <Compass className="h-5 w-5" />
                  </div>
                  <p className="font-display text-sm font-semibold text-[#F8FAFC]">
                    No location selected yet
                  </p>
                  <p className="mt-1 text-xs text-[#94A3B8] leading-relaxed">
                    Search any place worldwide or click directly on the interactive map to view
                    address details, coordinates, nearby attractions, and routes.
                  </p>
                </div>
              )}
            </div>
          ) : (
            <DirectionsPanel />
          )}
        </div>
      </aside>

      {/* Main Interactive Map Canvas */}
      <div className="flex-1 p-3 sm:p-4 lg:p-0 min-h-[480px] lg:min-h-0">
        <InteractiveMap
          selectedLocation={selectedLocation}
          userLocation={userLocation}
          route={activeRoute}
          heightClass="h-[520px] lg:h-full"
          className="lg:rounded-none lg:border-0"
          onMapClick={handleMapClick}
        />
      </div>
    </div>
  );
};
