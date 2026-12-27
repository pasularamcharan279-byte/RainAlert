import React, { useEffect, useMemo, useState } from 'react';
import {
  MapContainer,
  Marker,
  Polyline,
  Popup,
  TileLayer,
  ZoomControl,
  useMap,
  useMapEvents,
} from 'react-leaflet';
import L from 'leaflet';
import { ArrowUpRight, Layers, Navigation, Bookmark, Check } from 'lucide-react';
import { Link } from 'react-router-dom';
import { LocationData, MapStyleId, NearbyPlace, RouteResult } from '../../types/location';
import {
  CATEGORY_COLORS,
  MAP_STYLES,
  createCategoryDot,
  createPrimaryPin,
  createRoutePin,
  createUserPin,
} from './mapIcons';
import { buildLocationQueryString, formatDistance } from '../../utils/format';
import { useExplorer } from '../../context/ExplorerContext';

interface InteractiveMapProps {
  center?: [number, number];
  zoom?: number;
  selectedLocation?: LocationData | null;
  userLocation?: LocationData | null;
  nearbyPlaces?: NearbyPlace[];
  activeNearbyId?: string | null;
  route?: RouteResult | null;
  markers?: LocationData[];
  heightClass?: string;
  className?: string;
  showLayerSwitcher?: boolean;
  showLocateButton?: boolean;
  onMapClick?: (lat: number, lon: number) => void;
  onSelectNearby?: (place: NearbyPlace) => void;
  onSelectMarker?: (loc: LocationData) => void;
  defaultStyle?: MapStyleId;
  scrollWheelZoom?: boolean;
}

const MapController: React.FC<{
  center: [number, number];
  zoom: number;
  selectedLocation?: LocationData | null;
  route?: RouteResult | null;
  onMapClick?: (lat: number, lon: number) => void;
}> = ({ center, zoom, selectedLocation, route, onMapClick }) => {
  const map = useMap();

  useMapEvents({
    click(e) {
      if (onMapClick) {
        onMapClick(e.latlng.lat, e.latlng.lng);
      }
    },
  });

  // Fit bounds smoothly when a route becomes active
  useEffect(() => {
    if (route && route.coordinates.length > 1) {
      const bounds = L.latLngBounds(route.coordinates);
      map.flyToBounds(bounds, {
        padding: [64, 64],
        duration: 1.1,
        maxZoom: 15,
      });
    }
  }, [route, map]);

  // Smooth fly to selected location
  useEffect(() => {
    if (route) return;
    if (selectedLocation) {
      if (selectedLocation.boundingBox) {
        const [south, west, north, east] = selectedLocation.boundingBox;
        const isSmallPoint = Math.abs(north - south) < 0.002 && Math.abs(east - west) < 0.002;
        if (isSmallPoint) {
          map.flyTo([selectedLocation.lat, selectedLocation.lon], 15, { duration: 1.1 });
        } else {
          const bounds = L.latLngBounds([
            [south, west],
            [north, east],
          ]);
          map.flyToBounds(bounds, { padding: [48, 48], maxZoom: 14, duration: 1.1 });
        }
      } else {
        map.flyTo([selectedLocation.lat, selectedLocation.lon], Math.max(zoom, 12), {
          duration: 1.1,
        });
      }
    }
  }, [selectedLocation?.id, selectedLocation?.lat, selectedLocation?.lon, route, map, zoom]);

  // Center fallback when no selectedLocation and center changes explicitly
  useEffect(() => {
    if (!selectedLocation && !route) {
      map.setView(center, zoom, { animate: true });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [center[0], center[1], zoom]);

  return null;
};

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  center = [20, 12],
  zoom = 2,
  selectedLocation,
  userLocation,
  nearbyPlaces = [],
  activeNearbyId,
  route,
  markers = [],
  heightClass = 'h-[500px]',
  className = '',
  showLayerSwitcher = true,
  showLocateButton = true,
  onMapClick,
  onSelectNearby,
  onSelectMarker,
  defaultStyle = 'dark',
  scrollWheelZoom = true,
}) => {
  const [styleId, setStyleId] = useState<MapStyleId>(defaultStyle);
  const [layersOpen, setLayersOpen] = useState(false);
  const { isSaved, toggleSavePlace, locateUser, isLocating } = useExplorer();

  const tileConfig = useMemo(
    () => MAP_STYLES.find((s) => s.id === styleId) ?? MAP_STYLES[0],
    [styleId]
  );

  const primaryIcon = useMemo(() => createPrimaryPin('#6C8CFF'), []);
  const userIcon = useMemo(() => createUserPin(), []);
  const originIcon = useMemo(() => createRoutePin('A', '#43D9C5'), []);
  const destIcon = useMemo(() => createRoutePin('B', '#6C8CFF'), []);

  const initialCenter: [number, number] = selectedLocation
    ? [selectedLocation.lat, selectedLocation.lon]
    : center;

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-white/[0.1] bg-[#080D19] shadow-glass ${heightClass} ${className}`}
    >
      <MapContainer
        center={initialCenter}
        zoom={selectedLocation ? Math.max(zoom, 11) : zoom}
        scrollWheelZoom={scrollWheelZoom}
        zoomControl={false}
        className="h-full w-full z-0"
      >
        <TileLayer
          key={tileConfig.id}
          url={tileConfig.url}
          attribution={tileConfig.attribution}
          maxZoom={tileConfig.maxZoom}
          subdomains={tileConfig.subdomains || 'abc'}
        />
        <ZoomControl position="bottomright" />

        <MapController
          center={center}
          zoom={zoom}
          selectedLocation={selectedLocation}
          route={route}
          onMapClick={onMapClick}
        />

        {/* Route polyline */}
        {route && route.coordinates.length > 1 && (
          <>
            <Polyline
              positions={route.coordinates}
              pathOptions={{
                color: '#6C8CFF',
                weight: 9,
                opacity: 0.25,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
            <Polyline
              positions={route.coordinates}
              pathOptions={{
                color: '#43D9C5',
                weight: 4,
                opacity: 0.95,
                lineCap: 'round',
                lineJoin: 'round',
              }}
            />
            <Marker position={[route.origin.lat, route.origin.lon]} icon={originIcon}>
              <Popup>
                <div className="p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#43D9C5]">
                    Origin
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[#F8FAFC]">{route.origin.name}</p>
                  <p className="mt-0.5 text-xs text-[#94A3B8]">{route.origin.address}</p>
                </div>
              </Popup>
            </Marker>
            <Marker
              position={[route.destination.lat, route.destination.lon]}
              icon={destIcon}
            >
              <Popup>
                <div className="p-3.5">
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6C8CFF]">
                    Destination
                  </p>
                  <p className="mt-0.5 text-sm font-semibold text-[#F8FAFC]">
                    {route.destination.name}
                  </p>
                  <p className="mt-0.5 text-xs text-[#94A3B8]">{route.destination.address}</p>
                </div>
              </Popup>
            </Marker>
          </>
        )}

        {/* Generic showcase / saved markers */}
        {markers.map((loc) => (
          <Marker
            key={loc.id}
            position={[loc.lat, loc.lon]}
            icon={primaryIcon}
            eventHandlers={{
              click: () => onSelectMarker?.(loc),
            }}
          >
            <Popup>
              <div className="p-4">
                <p className="text-sm font-semibold text-[#F8FAFC]">{loc.name}</p>
                <p className="mt-1 text-xs text-[#94A3B8] line-clamp-2">{loc.address}</p>
                <p className="mt-2 font-mono text-[10px] text-[#64748B]">
                  {loc.lat.toFixed(4)}°, {loc.lon.toFixed(4)}°
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <Link
                    to={buildLocationQueryString(loc)}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#6C8CFF]/20 border border-[#6C8CFF]/30 px-2.5 py-1.5 text-[11px] font-medium text-[#CBD5E1] hover:bg-[#6C8CFF]/30 hover:text-white transition"
                  >
                    Details <ArrowUpRight className="h-3 w-3" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleSavePlace(loc)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-[#CBD5E1] hover:bg-white/10 transition"
                  >
                    {isSaved(loc) ? (
                      <>
                        <Check className="h-3 w-3 text-[#43D9C5]" /> Saved
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-3 w-3" /> Save
                      </>
                    )}
                  </button>
                </div>
              </div>
            </Popup>
          </Marker>
        ))}

        {/* Nearby place markers */}
        {nearbyPlaces.map((place) => {
          const isActive = activeNearbyId === place.id;
          const color = CATEGORY_COLORS[place.nearbyCategory] || '#6C8CFF';
          return (
            <Marker
              key={place.id}
              position={[place.lat, place.lon]}
              icon={createCategoryDot(color, isActive)}
              eventHandlers={{
                click: () => onSelectNearby?.(place),
              }}
            >
              <Popup>
                <div className="p-3.5 max-w-[240px]">
                  <div className="flex items-center justify-between gap-2">
                    <span
                      className="inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide"
                      style={{ backgroundColor: `${color}22`, color }}
                    >
                      {place.nearbyCategory}
                    </span>
                    <span className="font-mono text-[10px] text-[#94A3B8]">
                      {formatDistance(place.distanceMeters)}
                    </span>
                  </div>
                  <p className="mt-2 text-sm font-semibold text-[#F8FAFC]">{place.name}</p>
                  <p className="mt-0.5 text-xs text-[#94A3B8] line-clamp-2">{place.address}</p>
                  <Link
                    to={buildLocationQueryString(place)}
                    className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[#6C8CFF] hover:text-[#43D9C5] transition"
                  >
                    View location details <ArrowUpRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              </Popup>
            </Marker>
          );
        })}

        {/* Primary selected location marker */}
        {selectedLocation && !route && (
          <Marker
            position={[selectedLocation.lat, selectedLocation.lon]}
            icon={primaryIcon}
          >
            <Popup>
              <div className="p-4 max-w-[250px]">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#6C8CFF]">
                  Selected Location
                </p>
                <p className="mt-1 text-sm font-semibold text-[#F8FAFC]">
                  {selectedLocation.name}
                </p>
                <p className="mt-1 text-xs text-[#94A3B8] leading-relaxed">
                  {selectedLocation.address}
                </p>
                <p className="mt-2 font-mono text-[10px] text-[#64748B]">
                  {selectedLocation.lat.toFixed(5)}°, {selectedLocation.lon.toFixed(5)}°
                </p>
                <div className="mt-3 flex items-center gap-2">
                  <Link
                    to={buildLocationQueryString(selectedLocation)}
                    className="inline-flex items-center gap-1 rounded-lg bg-gradient-to-r from-[#6C8CFF] to-[#43D9C5] px-3 py-1.5 text-[11px] font-semibold text-[#080D19] hover:brightness-110 transition"
                  >
                    Full Details <ArrowUpRight className="h-3 w-3" />
                  </Link>
                  <button
                    type="button"
                    onClick={() => toggleSavePlace(selectedLocation)}
                    className="inline-flex items-center gap-1 rounded-lg border border-white/10 bg-white/5 px-2.5 py-1.5 text-[11px] font-medium text-[#CBD5E1] hover:bg-white/10 transition"
                  >
                    {isSaved(selectedLocation) ? (
                      <>
                        <Check className="h-3 w-3 text-[#43D9C5]" /> Saved
                      </>
                    ) : (
                      <>
                        <Bookmark className="h-3 w-3" /> Save
                      </>
                    )}
                  </button>
                </div>
              </div>
            </Popup>
          </Marker>
        )}

        {/* User geolocation beacon */}
        {userLocation && (
          <Marker position={[userLocation.lat, userLocation.lon]} icon={userIcon}>
            <Popup>
              <div className="p-3.5">
                <p className="text-[10px] font-semibold uppercase tracking-wider text-[#43D9C5]">
                  Your Position
                </p>
                <p className="mt-0.5 text-sm font-semibold text-[#F8FAFC]">
                  {userLocation.city || userLocation.name}
                </p>
                <p className="mt-1 font-mono text-[10px] text-[#94A3B8]">
                  {userLocation.lat.toFixed(5)}°, {userLocation.lon.toFixed(5)}°
                </p>
              </div>
            </Popup>
          </Marker>
        )}
      </MapContainer>

      {/* Top-right floating map controls */}
      {(showLayerSwitcher || showLocateButton) && (
        <div className="absolute right-3.5 top-3.5 z-[500] flex flex-col items-end gap-2">
          {showLayerSwitcher && (
            <div className="relative">
              <button
                type="button"
                onClick={() => setLayersOpen((v) => !v)}
                aria-label="Switch map layer"
                title="Switch map layer"
                className="flex h-10 w-10 items-center justify-center rounded-xl glass-panel-strong text-[#F8FAFC] hover:border-[#6C8CFF]/40 transition"
              >
                <Layers className="h-4 w-4 text-[#6C8CFF]" />
              </button>

              {layersOpen && (
                <div className="absolute right-0 mt-2 w-48 rounded-2xl glass-panel-strong p-2 animate-scale-in">
                  <p className="px-2.5 py-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
                    Map Style
                  </p>
                  {MAP_STYLES.map((s) => (
                    <button
                      key={s.id}
                      type="button"
                      onClick={() => {
                        setStyleId(s.id);
                        setLayersOpen(false);
                      }}
                      className={`mt-0.5 flex w-full flex-col items-start rounded-xl px-2.5 py-2 text-left transition ${
                        styleId === s.id
                          ? 'bg-[#6C8CFF]/18 text-[#F8FAFC] border border-[#6C8CFF]/30'
                          : 'text-[#CBD5E1] hover:bg-white/[0.06] border border-transparent'
                      }`}
                    >
                      <span className="text-xs font-semibold">{s.label}</span>
                      <span className="text-[10px] text-[#94A3B8]">{s.description}</span>
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}

          {showLocateButton && (
            <button
              type="button"
              onClick={() => locateUser()}
              disabled={isLocating}
              aria-label="Find my current location"
              title="Find my current location"
              className="flex h-10 w-10 items-center justify-center rounded-xl glass-panel-strong text-[#F8FAFC] hover:border-[#43D9C5]/40 transition disabled:opacity-60"
            >
              <Navigation
                className={`h-4 w-4 text-[#43D9C5] ${isLocating ? 'animate-pulse' : ''}`}
              />
            </button>
          )}
        </div>
      )}
    </div>
  );
};
